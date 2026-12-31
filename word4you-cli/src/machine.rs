use crate::cli_contract::{
    CommandName, Composition, Connection, Definition, ErrorCode, ErrorReply, NotebookChange, Reply,
    VERSION,
};
use crate::config::Config;
use crate::model_content::InvalidModelContent;
use crate::notebook::{self, Mutation};
use crate::text_processor::TextProcessor;
use crate::utils::{classify_input, validate_text, EntryNotFound};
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
            processor()?
                .explain(text, &classify_input(text))
                .await
                .map(Data::Definition)
                .map_err(provider_error)
        }
        Commands::Compose {
            word1: Some(word1),
            word2: Some(word2),
        } => {
            let (word1, word2) = (word1.trim(), word2.trim());
            validate_input(word1)?;
            validate_input(word2)?;
            processor()?
                .compose_sentence(word1, word2)
                .await
                .map(Data::Composition)
                .map_err(provider_error)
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
    if let Some(invalid) = err.downcast_ref::<InvalidModelContent>() {
        return error(ErrorCode::InvalidProviderOutput, invalid.to_string());
    }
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
