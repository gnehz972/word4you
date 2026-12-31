use serde_json::Value;
use std::fs;
use std::path::Path;
use std::process::{Command, Output, Stdio};
use tempfile::tempdir;

fn cli(home: &Path) -> Command {
    let mut command = Command::new(env!("CARGO_BIN_EXE_word4you"));
    command
        .env_clear()
        .env("HOME", home)
        .env("XDG_CONFIG_HOME", home)
        .env("WORD4YOU_VOCABULARY_BASE_DIR", home)
        .env("PATH", std::env::var_os("PATH").unwrap())
        .stdin(Stdio::null())
        .arg("--json");
    command
}

fn reply(output: Output, command: &str, code: i32) -> Value {
    assert_eq!(
        output.status.code(),
        Some(code),
        "{}",
        String::from_utf8_lossy(&output.stderr)
    );
    let stdout = std::str::from_utf8(&output.stdout).unwrap();
    assert_eq!(stdout.lines().count(), 1);
    assert!(stdout.ends_with('\n'));
    let value: Value = serde_json::from_str(stdout).unwrap();
    assert_eq!(value["version"], 1);
    assert_eq!(value["command"], command);
    assert_eq!(value["ok"], code == 0);
    if code == 0 {
        assert!(value.get("error").is_none());
    } else {
        assert!(value.get("data").is_none());
    }
    value
}

#[test]
fn mutates_notebook_without_provider_and_rejects_partial_timestamps() {
    let dir = tempdir().unwrap();
    let notebook = dir.path().join("word4you/vocabulary_notebook.md");
    let timestamp = "2024-06-07T08:09:10.000Z";
    let first = format!("## first\n\n**第一**\n\n<!-- timestamp={timestamp} -->\n\n---");
    let second = "## second\n\n**第二**\n\n<!-- timestamp=2024-06-07T08:09:11.000Z -->\n\n---";
    for content in [first.as_str(), second] {
        let output = cli(dir.path())
            .args(["save", "--", content])
            .output()
            .unwrap();
        assert!(String::from_utf8_lossy(&output.stderr).contains("Saving to vocabulary notebook"));
        let value = reply(output, "save", 0);
        assert_eq!(value["data"]["git"]["status"], "disabled");
    }

    let original = fs::read_to_string(&notebook).unwrap();
    let value = reply(
        cli(dir.path())
            .args(["delete", "2024-06-07"])
            .output()
            .unwrap(),
        "delete",
        1,
    );
    assert_eq!(value["error"]["code"], "missing_entry");
    assert_eq!(fs::read_to_string(&notebook).unwrap(), original);

    let value = reply(
        cli(dir.path())
            .args(["update", "--content=not a notebook entry", "--", timestamp])
            .output()
            .unwrap(),
        "update",
        1,
    );
    assert_eq!(value["error"]["code"], "invalid_input");
    assert_eq!(fs::read_to_string(&notebook).unwrap(), original);

    let replacement =
        format!("--content=## revised\n\n**修改**\n\n<!-- timestamp={timestamp} -->\n\n---");
    reply(
        cli(dir.path())
            .args(["update", &replacement, "--", timestamp])
            .output()
            .unwrap(),
        "update",
        0,
    );
    let updated = fs::read_to_string(&notebook).unwrap();
    assert!(updated.starts_with("## revised"));
    assert!(!updated.contains("## first"));
    assert!(updated.contains(second));

    reply(
        cli(dir.path())
            .args(["delete", "--", timestamp])
            .output()
            .unwrap(),
        "delete",
        0,
    );
    assert_eq!(
        fs::read_to_string(&notebook).unwrap(),
        format!("{second}\n")
    );
}

#[test]
fn distinguishes_local_io_error_from_git_failure_after_local_write() {
    let dir = tempdir().unwrap();
    let notebook_dir = dir.path().join("word4you");
    let notebook = notebook_dir.join("vocabulary_notebook.md");
    fs::create_dir_all(&notebook).unwrap();
    let content = "## example\n\n**例子**";
    let value = reply(
        cli(dir.path())
            .args(["save", "--", content])
            .output()
            .unwrap(),
        "save",
        1,
    );
    assert_eq!(value["error"]["code"], "notebook_io");
    fs::remove_dir(&notebook).unwrap();
    fs::write(notebook_dir.join(".git"), "invalid git directory").unwrap();

    let value = reply(
        cli(dir.path())
            .env("WORD4YOU_GIT_ENABLED", "true")
            .args(["save", "--", content])
            .output()
            .unwrap(),
        "save",
        0,
    );
    assert_eq!(value["data"]["git"]["status"], "failed");
    assert!(value["data"]["git"]["warning"]
        .as_str()
        .unwrap()
        .contains("Git commit failed"));
    assert!(fs::read_to_string(notebook).unwrap().starts_with(content));
}

#[test]
fn remote_sync_keeps_stdout_structured_and_redacts_git_diagnostics() {
    let dir = tempdir().unwrap();
    let remote = dir.path().join("remote.git");
    let status = Command::new("git")
        .args(["init", "--quiet", "--bare"])
        .arg(&remote)
        .status()
        .unwrap();
    assert!(status.success());

    let value = reply(
        cli(dir.path())
            .env("WORD4YOU_GIT_ENABLED", "true")
            .env("WORD4YOU_GIT_REMOTE_URL", &remote)
            .args(["save", "--", "## Sync test"])
            .output()
            .unwrap(),
        "save",
        0,
    );
    assert_eq!(value["data"]["git"]["status"], "synced");

    let other = tempdir().unwrap();
    let missing_remote = other.path().join("unavailable-remote-test-marker");
    let output = cli(other.path())
        .env("WORD4YOU_GIT_ENABLED", "true")
        .env("WORD4YOU_GIT_REMOTE_URL", missing_remote)
        .args(["save", "--", "## Sync warning"])
        .output()
        .unwrap();
    assert!(!String::from_utf8_lossy(&output.stderr).contains("unavailable-remote-test-marker"));
    let value = reply(output, "save", 0);
    assert_eq!(value["data"]["git"]["status"], "failed");
    assert!(value["data"]["git"]["warning"]
        .as_str()
        .unwrap()
        .contains("Git sync failed"));
}

#[test]
fn missing_selected_key_and_incomplete_compose_do_not_start_onboarding() {
    let dir = tempdir().unwrap();
    let output = cli(dir.path())
        .env("WORD4YOU_AI_PROVIDER", "qwen")
        .env("WORD4YOU_GEMINI_API_KEY", "unused-fixture")
        .arg("test")
        .output()
        .unwrap();
    assert!(output.stderr.is_empty());
    let value = reply(output, "test", 1);
    assert_eq!(value["error"]["code"], "configuration");
    assert!(value["error"]["message"]
        .as_str()
        .unwrap()
        .contains("Qwen API key"));
    let value = reply(
        cli(dir.path()).args(["compose", "one"]).output().unwrap(),
        "compose",
        1,
    );
    assert_eq!(value["error"]["code"], "invalid_input");
}
