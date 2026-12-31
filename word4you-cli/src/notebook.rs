use crate::config::Config;
use crate::git_section_sync::{GitSectionSynchronizer, SyncResult};
use crate::git_utils::{commit, init_git_repo};
use crate::utils::{get_work_dir, mutate_notebook};
use anyhow::{bail, Result};
use console::Term;
use std::path::Path;

pub enum Mutation<'a> {
    Save(&'a str),
    Delete(&'a str),
    Update {
        timestamp: &'a str,
        content: &'a str,
    },
}

impl Mutation<'_> {
    pub fn operation(&self) -> &'static str {
        match self {
            Self::Save(_) => "Save",
            Self::Delete(_) => "Delete",
            Self::Update { .. } => "Update",
        }
    }

    fn inputs(&self) -> (Option<&str>, Option<&str>) {
        match self {
            Self::Save(content) => (None, Some(content)),
            Self::Delete(timestamp) => (Some(timestamp), None),
            Self::Update { timestamp, content } => (Some(timestamp), Some(content)),
        }
    }

    pub fn validate(&self) -> Result<()> {
        let (timestamp, content) = self.inputs();
        if timestamp.is_some_and(|value| value.trim().is_empty()) {
            bail!("Entry timestamp cannot be empty.");
        }
        if content.is_some_and(|value| {
            value
                .trim()
                .lines()
                .next()
                .and_then(|line| line.strip_prefix("## "))
                .is_none_or(|heading| heading.trim().is_empty())
        }) {
            bail!("Notebook content must start with a non-empty level-two heading.");
        }
        Ok(())
    }
}

pub fn apply(
    config: &Config,
    mutation: Mutation<'_>,
    progress: impl Fn(&str),
    git_terminal: Option<Term>,
) -> Result<GitOutcome> {
    let (timestamp, content) = mutation.inputs();
    progress(match mutation {
        Mutation::Save(_) => "Saving to vocabulary notebook...",
        Mutation::Delete(_) => "Deleting from vocabulary notebook...",
        Mutation::Update { .. } => "Updating vocabulary notebook...",
    });
    mutate_notebook(
        Path::new(&config.vocabulary_notebook_file),
        timestamp,
        content,
    )?;
    if !config.git_enabled {
        return Ok(GitOutcome::Disabled);
    }

    progress("Committing notebook changes locally...");
    let commit_locally = || -> Result<()> {
        let work_dir = get_work_dir(&config.vocabulary_notebook_file)?;
        init_git_repo(&work_dir, config.git_remote_url.as_deref())?;
        let message = format!(
            "{} text: {} - {}",
            mutation.operation(),
            timestamp.unwrap_or("content"),
            chrono::Utc::now().format("%Y-%m-%d %H:%M:%S")
        );
        commit(&message, &config.vocabulary_notebook_file)
    };
    if commit_locally().is_err() {
        return Ok(GitOutcome::Failed {
            warning: "Notebook changed locally, but the Git commit failed.".into(),
        });
    }
    if config.git_remote_url.is_none() {
        return Ok(GitOutcome::Committed);
    }

    progress("Synchronizing the vocabulary notebook...");
    match GitSectionSynchronizer::new(config.clone(), git_terminal).sync_with_remote() {
        Ok(SyncResult::Success) => Ok(GitOutcome::Synced),
        Ok(SyncResult::FAIL) | Err(_) => Ok(GitOutcome::Failed {
            warning: "Notebook changed locally, but Git sync failed.".into(),
        }),
    }
}
use crate::cli_contract::GitOutcome;
