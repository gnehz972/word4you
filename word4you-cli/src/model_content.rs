use crate::cli_contract::{Composition, Definition, InputKind};
use crate::utils::InputType;
use serde::{de::DeserializeOwned, Deserialize};

#[derive(Debug)]
pub struct InvalidModelContent;

impl std::fmt::Display for InvalidModelContent {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        f.write_str("The AI response did not match the requested format. Try again.")
    }
}

impl std::error::Error for InvalidModelContent {}

#[derive(Deserialize)]
#[serde(deny_unknown_fields)]
struct Explanation {
    translation: String,
    definition: Option<String>,
    pronunciation: Option<String>,
    example_en: Option<String>,
    example_zh: Option<String>,
    tip: Option<String>,
}

#[derive(Deserialize)]
#[serde(deny_unknown_fields)]
struct Sentences {
    english: String,
    chinese: String,
}

fn decode<T: DeserializeOwned>(output: &str) -> Result<T, InvalidModelContent> {
    let output = output.trim();
    let json = match output.split_once('\n') {
        Some((fence, body)) if matches!(fence.trim_end(), "```json" | "```") => {
            body.strip_suffix("\n```").ok_or(InvalidModelContent)?
        }
        _ => output,
    };
    serde_json::from_str(json).map_err(|_| InvalidModelContent)
}

fn required(value: String) -> Result<String, InvalidModelContent> {
    let value = line(&value);
    if value.is_empty() {
        return Err(InvalidModelContent);
    }
    Ok(value)
}

fn optional(value: Option<String>) -> Result<Option<String>, InvalidModelContent> {
    value.map(required).transpose()
}

fn line(value: &str) -> String {
    value.split_whitespace().collect::<Vec<_>>().join(" ")
}

pub fn definition(
    text: &str,
    input_type: &InputType,
    output: &str,
) -> Result<Definition, InvalidModelContent> {
    let content: Explanation = decode(output)?;
    let translation = required(content.translation)?;
    let definition = optional(content.definition)?;
    let pronunciation = optional(content.pronunciation.map(|value| {
        let mut bare = value.trim();
        while let Some(inner) = bare
            .strip_prefix('/')
            .and_then(|value| value.strip_suffix('/'))
        {
            bare = inner.trim();
        }
        bare.to_owned()
    }))?;
    let example_en = optional(content.example_en)?;
    let example_zh = optional(content.example_zh)?;
    let tip = optional(content.tip)?;
    let kind = match input_type {
        InputType::Sentence => InputKind::Sentence,
        InputType::Word if definition.is_some() => InputKind::Word,
        InputType::Phrase if definition.is_some() => InputKind::Phrase,
        _ => return Err(InvalidModelContent),
    };
    let mut sections = vec![format!("## {}", line(text))];
    if let Some(value) = &pronunciation {
        sections.push(format!("*/{value}/*"));
    }
    if let Some(value) = &definition {
        sections.push(format!("> {value}"));
    }
    sections.push(format!("**{translation}**"));
    let examples = [example_en.as_deref(), example_zh.as_deref()]
        .into_iter()
        .flatten()
        .map(|value| format!("- {value}"))
        .collect::<Vec<_>>();
    if !examples.is_empty() {
        sections.push(examples.join("\n"));
    }
    if let Some(value) = &tip {
        sections.push(format!("*{value}*"));
    }
    Ok(Definition {
        text: text.to_owned(),
        kind,
        translation,
        markdown: sections.join("\n\n"),
        pronunciation,
        definition,
        example_en,
        example_zh,
        tip,
    })
}

pub fn composition(
    word1: &str,
    word2: &str,
    output: &str,
) -> Result<Composition, InvalidModelContent> {
    let content: Sentences = decode(output)?;
    Ok(Composition {
        word1: word1.to_owned(),
        word2: word2.to_owned(),
        english: required(content.english)?,
        chinese: required(content.chinese)?,
    })
}

pub fn composition_markdown(content: &Composition) -> String {
    format!(
        "## {} + {}\n\n- {}\n\n- {}",
        line(&content.word1),
        line(&content.word2),
        content.english,
        content.chinese
    )
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn renders_one_pair_of_pronunciation_slashes() {
        for pronunciation in ["ˈbjuːtɪfəl", "/ˈbjuːtɪfəl/", "//ˈbjuːtɪfəl//"] {
            let output = serde_json::json!({
                "translation": "美丽的",
                "definition": "Pleasing to look at.",
                "pronunciation": pronunciation,
            });
            let result = definition("beautiful", &InputType::Word, &output.to_string()).unwrap();
            assert_eq!(result.pronunciation.as_deref(), Some("ˈbjuːtɪfəl"));
            assert_eq!(result.markdown.lines().nth(2), Some("*/ˈbjuːtɪfəl/*"));
        }
    }

    #[test]
    fn renders_named_fields_in_notebook_format_without_guessing_language() {
        let output = "```json\n{\"example_zh\":\"她学会了坚持。\",\"tip\":\"A useful concept.\",\"translation\":\"Resilience\",\"example_en\":\"The term 韧性 describes resilience.\",\"pronunciation\":\"rèn xìng\",\"definition\":\"Ability to recover.\"}\n```";
        let parsed = definition("韧性", &InputType::Word, output).unwrap();
        assert_eq!(
            parsed.example_en.as_deref(),
            Some("The term 韧性 describes resilience.")
        );
        assert_eq!(parsed.markdown, "## 韧性\n\n*/rèn xìng/*\n\n> Ability to recover.\n\n**Resilience**\n\n- The term 韧性 describes resilience.\n- 她学会了坚持。\n\n*A useful concept.*");
    }

    #[test]
    fn supports_translation_only_sentences_and_independent_optional_examples() {
        let parsed = definition(
            "Hello,\nworld!",
            &InputType::Sentence,
            r#"{"translation":"你好，世界！"}"#,
        )
        .unwrap();
        assert!(parsed.definition.is_none());
        assert_eq!(parsed.markdown, "## Hello, world!\n\n**你好，世界！**");
        let parsed = definition(
            "hello",
            &InputType::Word,
            r#"{"translation":"你好","definition":"A greeting.","example_zh":"你好！","tip":null}"#,
        )
        .unwrap();
        assert!(parsed.example_en.is_none());
        assert_eq!(parsed.example_zh.as_deref(), Some("你好！"));
    }

    #[test]
    fn rejects_invalid_model_content() {
        for output in [
            "## hello\n**你好**",
            r#"{"translation":"你好"}"#,
            r#"{"translation":" ", "definition":"A greeting."}"#,
            r#"{"translation":"你好", "definition":"A greeting.", "example_en":42}"#,
            r#"{"translation":"你好", "definition":"A greeting.", "markdown":"extra"}"#,
        ] {
            assert!(definition("hello", &InputType::Word, output).is_err());
        }
        assert!(composition("one", "two", r#"{"english":"One and two.","chinese":" "}"#).is_err());
        let parsed = composition(
            "one",
            "two",
            r#"{"chinese":"一和二。","english":"One and two."}"#,
        )
        .unwrap();
        assert_eq!(
            composition_markdown(&parsed),
            "## one + two\n\n- One and two.\n\n- 一和二。"
        );
    }
}
