use serde::{Deserialize, Serialize};

pub const VERSION: u8 = 1;

#[derive(Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum CommandName {
    Query,
    Compose,
    Save,
    Delete,
    Update,
    Test,
}

#[derive(Serialize, Deserialize)]
pub struct ErrorReply {
    pub code: ErrorCode,
    pub message: String,
}

#[derive(Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum ErrorCode {
    InvalidInput,
    Configuration,
    Provider,
    InvalidProviderOutput,
    MissingEntry,
    NotebookIo,
}

#[derive(Serialize, Deserialize)]
pub struct Reply<T> {
    pub version: u8,
    pub command: CommandName,
    pub ok: bool,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub data: Option<T>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub error: Option<ErrorReply>,
}

#[derive(Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum InputKind {
    Word,
    Phrase,
    Sentence,
}

#[derive(Serialize, Deserialize)]
pub struct Definition {
    pub text: String,
    pub kind: InputKind,
    pub translation: String,
    pub markdown: String,
    pub pronunciation: Option<String>,
    pub definition: Option<String>,
    pub example_en: Option<String>,
    pub example_zh: Option<String>,
    pub tip: Option<String>,
}

#[derive(Serialize, Deserialize)]
pub struct Composition {
    pub word1: String,
    pub word2: String,
    pub english: String,
    pub chinese: String,
}

#[derive(Debug, Serialize, Deserialize)]
#[serde(tag = "status", rename_all = "snake_case")]
pub enum GitOutcome {
    Disabled,
    Committed,
    Synced,
    Failed { warning: String },
}

#[derive(Serialize, Deserialize)]
pub struct NotebookChange {
    pub git: GitOutcome,
}

#[derive(Serialize, Deserialize)]
pub struct Connection {
    pub connected: bool,
}
