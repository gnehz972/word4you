use crate::cli_contract::{CommandName, Reply, VERSION};
use serde::de::DeserializeOwned;

pub fn decode<T: DeserializeOwned>(
    expected: CommandName,
    exit_code: Option<i32>,
    stdout: &[u8],
) -> Result<T, String> {
    let reply: Reply<T> = serde_json::from_slice(stdout).map_err(|_| {
        "Word4You sidecar did not return valid JSON. Rebuild the bundled CLI.".to_string()
    })?;
    if reply.version != VERSION || reply.command != expected {
        return Err(
            "Word4You sidecar returned a mismatched reply. Rebuild the bundled CLI.".into(),
        );
    }

    match (exit_code, reply.ok, reply.data, reply.error) {
        (Some(0), true, Some(data), None) => Ok(data),
        (Some(1), false, None, Some(error)) if !error.message.trim().is_empty() => {
            Err(error.message)
        }
        _ => Err("Word4You sidecar returned an invalid reply or exit status.".into()),
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::cli_contract::{GitOutcome, NotebookChange};

    const WARNING_REPLY: &[u8] =
        include_bytes!("../../../word4you-cli/tests/fixtures/local-write-git-warning.json");

    #[test]
    fn preserves_local_success_with_warning() {
        let change = decode::<NotebookChange>(CommandName::Save, Some(0), WARNING_REPLY).unwrap();
        assert!(
            matches!(change.git, GitOutcome::Failed { warning } if warning.contains("Git commit failed"))
        );
    }

    #[test]
    fn rejects_wrong_command_version_or_exit_status() {
        assert!(decode::<NotebookChange>(CommandName::Delete, Some(0), WARNING_REPLY).is_err());
        assert!(decode::<NotebookChange>(CommandName::Save, Some(1), WARNING_REPLY).is_err());
        assert!(decode::<NotebookChange>(CommandName::Save, Some(0), b"human output").is_err());
        let wrong_version =
            String::from_utf8_lossy(WARNING_REPLY).replace("\"version\":1", "\"version\":2");
        assert!(
            decode::<NotebookChange>(CommandName::Save, Some(0), wrong_version.as_bytes()).is_err()
        );
    }
}
