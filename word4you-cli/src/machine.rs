use crate::cli_contract::{
    CommandName, Composition, Connection, Definition, ErrorCode, ErrorReply, InputKind,
    NotebookChange, Reply, VERSION,
};
use crate::config::Config;
use crate::notebook::{self, Mutation};
use crate::text_processor::TextProcessor;
use crate::utils::{
    classify_input, validate_text, EntryNotFound, InputClassification, InputType, Language,
};
use crate::Commands;
use serde::Serialize;
use std::io::{self, Write};
use std::process::ExitCode;

#[derive(Serialize)]
#[serde(untagged)]
enum Data {
    Definition(Definition),
    Composition(Composition),
    Mutation(NotebookChange),
    Connection(Connection),
}

pub async fn run(command: Commands) -> anyhow::Result<ExitCode> {
    let name = match &command {
        Commands::Query { .. } => CommandName::Query,
        Commands::Compose { .. } => CommandName::Compose,
        Commands::Save { .. } => CommandName::Save,
        Commands::Delete { .. } => CommandName::Delete,
        Commands::Update { .. } => CommandName::Update,
        Commands::Test => CommandName::Test,
        Commands::Config { .. } => anyhow::bail!("Configuration does not support --json."),
    };
    let (data, error) = match execute(command).await {
        Ok(data) => (Some(data), None),
        Err(error) => (None, Some(error)),
    };
    let reply = Reply {
        version: VERSION,
        command: name,
        ok: error.is_none(),
        data,
        error,
    };
    let mut stdout = io::stdout().lock();
    serde_json::to_writer(&mut stdout, &reply)?;
    writeln!(stdout)?;
    stdout.flush()?;
    Ok(if reply.ok {
        ExitCode::SUCCESS
    } else {
        ExitCode::FAILURE
    })
}

async fn execute(command: Commands) -> Result<Data, ErrorReply> {
    match command {
        Commands::Query { word } => {
            let text = word.trim();
            validate_input(text)?;
            let classification = classify_input(text);
            let markdown = processor()?
                .explain(text, &classification)
                .await
                .map_err(provider_error)?;
            parse_definition(text, &classification, &markdown)
                .map(Data::Definition)
                .ok_or_else(invalid_output)
        }
        Commands::Compose {
            word1: Some(word1),
            word2: Some(word2),
        } => {
            let (word1, word2) = (word1.trim(), word2.trim());
            validate_input(word1)?;
            validate_input(word2)?;
            let markdown = processor()?
                .compose_sentence(word1, word2)
                .await
                .map_err(provider_error)?;
            parse_composition(word1, word2, &markdown)
                .map(Data::Composition)
                .ok_or_else(invalid_output)
        }
        Commands::Compose { .. } => Err(error(
            ErrorCode::InvalidInput,
            "Compose requires two words.",
        )),
        Commands::Save { content } => mutate(Mutation::Save(&content)),
        Commands::Delete { timestamp } => mutate(Mutation::Delete(&timestamp)),
        Commands::Update { timestamp, content } => mutate(Mutation::Update {
            timestamp: &timestamp,
            content: &content,
        }),
        Commands::Test => {
            processor()?
                .test_api_connection()
                .await
                .map_err(provider_error)?;
            Ok(Data::Connection(Connection { connected: true }))
        }
        Commands::Config { .. } => Err(error(
            ErrorCode::InvalidInput,
            "Configuration does not support --json.",
        )),
    }
}

fn validate_input(input: &str) -> Result<(), ErrorReply> {
    validate_text(input).map_err(|err| error(ErrorCode::InvalidInput, err.to_string()))
}

fn error(code: ErrorCode, message: impl Into<String>) -> ErrorReply {
    ErrorReply {
        code,
        message: message.into(),
    }
}

fn processor() -> Result<TextProcessor, ErrorReply> {
    Config::load()
        .map_err(|_| {
            error(
                ErrorCode::Configuration,
                "Could not load AI settings. Check the Word4You configuration.",
            )
        })
        .and_then(|config| {
            TextProcessor::new(config)
                .map_err(|err| error(ErrorCode::Configuration, err.to_string()))
        })
}

fn provider_error(err: anyhow::Error) -> ErrorReply {
    let message = if let Some(status) = err
        .downcast_ref::<reqwest::Error>()
        .and_then(reqwest::Error::status)
    {
        format!("AI provider returned HTTP {status}. Check your provider settings or try again.")
    } else {
        "AI provider request failed or returned an unreadable reply. Check your connection and provider settings.".into()
    };
    error(ErrorCode::Provider, message)
}

fn invalid_output() -> ErrorReply {
    error(
        ErrorCode::InvalidProviderOutput,
        "The AI response did not match the requested format. Try again.",
    )
}

fn mutate(mutation: Mutation<'_>) -> Result<Data, ErrorReply> {
    mutation
        .validate()
        .map_err(|err| error(ErrorCode::InvalidInput, err.to_string()))?;
    let config = Config::load_for_notebook().map_err(|_| {
        error(
            ErrorCode::Configuration,
            "Could not load vocabulary notebook settings.",
        )
    })?;
    notebook::apply(&config, mutation, |message| eprintln!("{message}"), None)
        .map(|git| Data::Mutation(NotebookChange { git }))
        .map_err(|err| {
            if err.is::<EntryNotFound>() {
                error(
                    ErrorCode::MissingEntry,
                    "Entry timestamp not found in vocabulary notebook.",
                )
            } else {
                error(
                    ErrorCode::NotebookIo,
                    "Could not change the vocabulary notebook. Check its location and permissions.",
                )
            }
        })
}

fn markdown_body(markdown: &str) -> Option<(&str, impl Iterator<Item = &str>)> {
    let markdown = markdown.trim();
    let markdown = match markdown.split_once('\n') {
        Some((fence, rest)) if matches!(fence.trim_end(), "```" | "```md" | "```markdown") => {
            rest.strip_suffix("\n```")?.trim()
        }
        _ => markdown,
    };
    let mut lines = markdown
        .lines()
        .map(str::trim)
        .filter(|line| !line.is_empty());
    nonempty(lines.next()?.strip_prefix("## ")?)?;
    Some((markdown, lines))
}

fn nonempty(value: &str) -> Option<&str> {
    (!value.trim().is_empty()).then_some(value.trim())
}

fn parse_definition(
    text: &str,
    classification: &InputClassification,
    output: &str,
) -> Option<Definition> {
    let (markdown, lines) = markdown_body(output)?;
    let mut pronunciation = None;
    let mut definition = None;
    let mut translation = None;
    let mut examples = Vec::new();
    let mut tip = None;
    for line in lines {
        if let Some(value) = line
            .strip_prefix("*/")
            .and_then(|value| value.strip_suffix("/*"))
        {
            set_once(&mut pronunciation, value)?;
        } else if let Some(value) = line.strip_prefix("> ") {
            set_once(&mut definition, value)?;
        } else if let Some(value) = line
            .strip_prefix("**")
            .and_then(|value| value.strip_suffix("**"))
        {
            set_once(&mut translation, value)?;
        } else if let Some(value) = line.strip_prefix("- ") {
            examples.push(nonempty(value)?.to_owned());
        } else if let Some(value) = line
            .strip_prefix('*')
            .and_then(|value| value.strip_suffix('*'))
        {
            set_once(&mut tip, value)?;
        } else {
            return None;
        }
    }
    let kind = match classification.input_type {
        InputType::Sentence => InputKind::Sentence,
        InputType::Word if definition.is_some() => InputKind::Word,
        InputType::Phrase if definition.is_some() => InputKind::Phrase,
        _ => return None,
    };
    let (example_en, example_zh) = match examples.len() {
        0 => (None, None),
        2 => {
            let second = examples.pop();
            let first = examples.pop();
            match classification.language {
                Language::Chinese => (second, first),
                _ => (first, second),
            }
        }
        // A single bullet could be either language when one of the pair is omitted.
        _ => return None,
    };
    Some(Definition {
        text: text.to_owned(),
        kind,
        markdown: markdown.to_owned(),
        translation: translation?,
        pronunciation,
        definition,
        example_en,
        example_zh,
        tip,
    })
}

fn set_once(target: &mut Option<String>, value: &str) -> Option<()> {
    if target.is_some() {
        return None;
    }
    *target = Some(nonempty(value)?.to_owned());
    Some(())
}

fn parse_composition(word1: &str, word2: &str, output: &str) -> Option<Composition> {
    let (_, mut lines) = markdown_body(output)?;
    let english = nonempty(lines.next()?.strip_prefix("- ")?)?;
    let chinese = nonempty(lines.next()?.strip_prefix("- ")?)?;
    if lines.next().is_some() {
        return None;
    }
    Some(Composition {
        word1: word1.to_owned(),
        word2: word2.to_owned(),
        english: english.to_owned(),
        chinese: chinese.to_owned(),
    })
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn normalizes_fenced_bilingual_examples_in_prompt_order() {
        let input = "韧性";
        let markdown = "## 韧性\n\n*/rèn xìng/*\n\n> Ability to recover.\n\n**Resilience**\n\n- 她学会了坚持。\n- The term 韧性 describes resilience.";
        let output = format!("```markdown\n{markdown}\n```");
        let parsed = parse_definition(input, &classify_input(input), &output).unwrap();
        assert_eq!(parsed.translation, "Resilience");
        assert_eq!(
            parsed.example_en.as_deref(),
            Some("The term 韧性 describes resilience.")
        );
        assert_eq!(parsed.example_zh.as_deref(), Some("她学会了坚持。"));
        assert_eq!(parsed.markdown, markdown);

        let mixed = "Hello 你好";
        let output = "## Hello 你好\n> A bilingual greeting\n**你好**\n- Hello, or 你好.\n- 你好！";
        let parsed = parse_definition(mixed, &classify_input(mixed), output).unwrap();
        assert_eq!(parsed.example_en.as_deref(), Some("Hello, or 你好."));
    }

    #[test]
    fn accepts_translation_only_sentences_but_rejects_ambiguous_or_empty_output() {
        let text = "The early bird catches the worm.";
        let output = "## The early bird catches the worm.\n\n**早起的鸟儿有虫吃。**";
        let parsed = parse_definition(text, &classify_input(text), output).unwrap();
        assert_eq!(parsed.translation, "早起的鸟儿有虫吃。");
        assert!(parsed.definition.is_none());
        assert!(parse_definition("one", &classify_input("one"), "## one\n**一**").is_none());
        assert!(
            parse_definition(text, &classify_input(text), "## Word\n** A **\n** B **").is_none()
        );
        assert!(parse_composition("one", "two", "## one + two\n- Only one example").is_none());
        let parsed =
            parse_composition("A", "B", "## A + B\n- A is good with B.\n- A适合搭配B。").unwrap();
        assert_eq!(parsed.chinese, "A适合搭配B。");
    }
}
