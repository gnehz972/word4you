#[path = "../../../word4you-cli/src/cli_contract.rs"]
mod cli_contract;
mod sidecar_reply;

use cli_contract::{CommandName, Composition, Connection, Definition, NotebookChange};
use serde::de::DeserializeOwned;
use serde::{Deserialize, Serialize};
use std::collections::HashSet;
use std::fs;
use std::path::PathBuf;
use tauri::AppHandle;
use tauri::Manager;
use tauri_plugin_shell::ShellExt;

const SETTINGS_FILE_NAME: &str = "settings.json";

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
struct AppSettings {
    ai_provider: String,
    gemini_api_key: String,
    gemini_model_name: String,
    qwen_api_key: String,
    qwen_model_name: String,
    vocabulary_base_dir: String,
    git_enabled: bool,
    git_remote_url: String,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
struct ImportPreview {
    source_entries: usize,
    existing_entries: usize,
    would_add_entries: usize,
    would_skip_entries: usize,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
struct ImportExportResult {
    mode: String,
    source_entries: usize,
    affected_entries: usize,
    skipped_entries: usize,
    notebook_path: String,
}

fn default_settings(_app: &AppHandle) -> Result<AppSettings, String> {
    Ok(AppSettings {
        ai_provider: "gemini".to_string(),
        gemini_api_key: String::new(),
        gemini_model_name: "gemini-2.5-flash-lite".to_string(),
        qwen_api_key: String::new(),
        qwen_model_name: "qwen-flash".to_string(),
        vocabulary_base_dir: "~".to_string(),
        git_enabled: false,
        git_remote_url: String::new(),
    })
}

fn home_dir() -> Result<PathBuf, String> {
    std::env::var("HOME")
        .map(PathBuf::from)
        .map_err(|err| format!("Failed to resolve HOME directory: {err}"))
}

fn resolve_base_dir(base_dir: &str) -> Result<PathBuf, String> {
    if base_dir.trim().is_empty() || base_dir == "~" {
        return home_dir();
    }
    if let Some(stripped) = base_dir.strip_prefix("~/") {
        return Ok(home_dir()?.join(stripped));
    }
    Ok(PathBuf::from(base_dir))
}

fn notebook_path_from_settings(settings: &AppSettings) -> Result<PathBuf, String> {
    Ok(resolve_base_dir(&settings.vocabulary_base_dir)?
        .join("word4you")
        .join("vocabulary_notebook.md"))
}

fn ensure_notebook_parent_exists(notebook_path: &PathBuf) -> Result<(), String> {
    let parent = notebook_path
        .parent()
        .ok_or_else(|| format!("Notebook path has no parent directory: {}", notebook_path.display()))?;
    fs::create_dir_all(parent)
        .map_err(|err| format!("Failed to create notebook parent directory: {err}"))
}

fn settings_file_path(app: &AppHandle) -> Result<PathBuf, String> {
    let config_dir = app
        .path()
        .app_config_dir()
        .map_err(|err| format!("Failed to resolve app config directory: {err}"))?;

    fs::create_dir_all(&config_dir)
        .map_err(|err| format!("Failed to create app config directory: {err}"))?;

    Ok(config_dir.join(SETTINGS_FILE_NAME))
}

fn read_settings(app: &AppHandle) -> Result<AppSettings, String> {
    let path = settings_file_path(app)?;
    if !path.exists() {
        return default_settings(app);
    }

    let raw = fs::read_to_string(&path)
        .map_err(|err| format!("Failed to read settings file {}: {err}", path.display()))?;
    let mut settings = serde_json::from_str::<AppSettings>(&raw).map_err(|err| {
        format!(
            "Failed to parse settings file {} as JSON: {err}",
            path.display()
        )
    })?;

    if settings.vocabulary_base_dir.trim().is_empty() {
        settings.vocabulary_base_dir = "~".to_string();
    }

    Ok(settings)
}

fn write_settings(app: &AppHandle, settings: &AppSettings) -> Result<(), String> {
    let path = settings_file_path(app)?;
    let content = serde_json::to_string_pretty(settings)
        .map_err(|err| format!("Failed to serialize settings: {err}"))?;
    fs::write(&path, content)
        .map_err(|err| format!("Failed to write settings file {}: {err}", path.display()))
}

fn settings_env(settings: &AppSettings) -> Vec<(String, String)> {
    vec![
        ("WORD4YOU_AI_PROVIDER".to_string(), settings.ai_provider.clone()),
        (
            "WORD4YOU_GEMINI_API_KEY".to_string(),
            settings.gemini_api_key.clone(),
        ),
        (
            "WORD4YOU_GEMINI_MODEL_NAME".to_string(),
            settings.gemini_model_name.clone(),
        ),
        ("WORD4YOU_QWEN_API_KEY".to_string(), settings.qwen_api_key.clone()),
        (
            "WORD4YOU_QWEN_MODEL_NAME".to_string(),
            settings.qwen_model_name.clone(),
        ),
        (
            "WORD4YOU_VOCABULARY_BASE_DIR".to_string(),
            settings.vocabulary_base_dir.clone(),
        ),
        (
            "WORD4YOU_GIT_ENABLED".to_string(),
            if settings.git_enabled {
                "true".to_string()
            } else {
                "false".to_string()
            },
        ),
        (
            "WORD4YOU_GIT_REMOTE_URL".to_string(),
            settings.git_remote_url.clone(),
        ),
    ]
}

fn split_sections(content: &str) -> Vec<String> {
    content
        .split("\n---\n")
        .map(str::trim)
        .filter(|section| !section.is_empty())
        .map(ToString::to_string)
        .collect()
}

fn section_title(section: &str) -> Option<String> {
    section.lines().next().and_then(|line| {
        line.strip_prefix("## ")
            .map(str::trim)
            .filter(|value| !value.is_empty())
            .map(ToString::to_string)
    })
}

fn import_preview(existing_content: &str, source_content: &str) -> ImportPreview {
    let existing_sections = split_sections(existing_content);
    let source_sections = split_sections(source_content);

    let existing_titles: HashSet<String> = existing_sections
        .iter()
        .filter_map(|section| section_title(section))
        .map(|title| title.to_lowercase())
        .collect();

    let mut would_add_entries = 0;
    let mut would_skip_entries = 0;

    for section in &source_sections {
        let is_existing = section_title(section)
            .map(|title| existing_titles.contains(&title.to_lowercase()))
            .unwrap_or(false);
        if is_existing {
            would_skip_entries += 1;
        } else {
            would_add_entries += 1;
        }
    }

    ImportPreview {
        source_entries: source_sections.len(),
        existing_entries: existing_sections.len(),
        would_add_entries,
        would_skip_entries,
    }
}

async fn run_word4you_sidecar<T: DeserializeOwned>(
    app: AppHandle,
    command: CommandName,
    args: Vec<String>,
    settings: AppSettings,
) -> Result<T, String> {
    let name = match command {
        CommandName::Query => "query",
        CommandName::Compose => "compose",
        CommandName::Save => "save",
        CommandName::Delete => "delete",
        CommandName::Update => "update",
        CommandName::Test => "test",
    };
    let output = app
        .shell()
        .sidecar("word4you")
        .map_err(|err| format!("Failed to create sidecar command: {err}"))?
        .args(["--json".to_owned(), name.to_owned()].into_iter().chain(args))
        .envs(settings_env(&settings))
        .output()
        .await
        .map_err(|err| format!("Failed to execute sidecar: {err}"))?;

    sidecar_reply::decode(command, output.status.code(), &output.stdout)
}

#[tauri::command]
fn load_config(app: AppHandle) -> Result<AppSettings, String> {
    read_settings(&app)
}

#[tauri::command]
fn save_config(app: AppHandle, config: AppSettings) -> Result<(), String> {
    write_settings(&app, &config)
}

#[tauri::command]
fn get_notebook_path(app: AppHandle) -> Result<String, String> {
    let settings = read_settings(&app)?;
    Ok(notebook_path_from_settings(&settings)?.display().to_string())
}

#[tauri::command]
fn load_saved_entries(app: AppHandle) -> Result<String, String> {
    let settings = read_settings(&app)?;
    let notebook_path = notebook_path_from_settings(&settings)?;
    if !notebook_path.exists() {
        return Ok(String::new());
    }
    fs::read_to_string(&notebook_path)
        .map_err(|err| format!("Failed to read notebook file {}: {err}", notebook_path.display()))
}

#[tauri::command]
async fn query_word(app: AppHandle, text: String) -> Result<Definition, String> {
    let settings = read_settings(&app)?;
    run_word4you_sidecar(app, CommandName::Query, vec!["--".into(), text], settings).await
}

#[tauri::command]
async fn save_entry(app: AppHandle, content: String) -> Result<NotebookChange, String> {
    let settings = read_settings(&app)?;
    run_word4you_sidecar(app, CommandName::Save, vec!["--".into(), content], settings).await
}

#[tauri::command]
async fn delete_entry(app: AppHandle, timestamp: String) -> Result<NotebookChange, String> {
    let settings = read_settings(&app)?;
    run_word4you_sidecar(app, CommandName::Delete, vec!["--".into(), timestamp], settings).await
}

#[tauri::command]
async fn update_entry(app: AppHandle, timestamp: String, content: String) -> Result<NotebookChange, String> {
    let settings = read_settings(&app)?;
    run_word4you_sidecar(
        app,
        CommandName::Update,
        vec![format!("--content={content}"), "--".into(), timestamp],
        settings,
    )
    .await
}

#[tauri::command]
async fn compose_words(app: AppHandle, word1: String, word2: String) -> Result<Composition, String> {
    let settings = read_settings(&app)?;
    run_word4you_sidecar(app, CommandName::Compose, vec!["--".into(), word1, word2], settings).await
}

#[tauri::command]
async fn test_connection(app: AppHandle) -> Result<bool, String> {
    let settings = read_settings(&app)?;
    let result: Connection = run_word4you_sidecar(app, CommandName::Test, vec![], settings).await?;
    if !result.connected {
        return Err("Word4You sidecar returned an invalid connection result.".into());
    }
    Ok(true)
}

#[tauri::command]
fn preview_import(app: AppHandle, source_path: String) -> Result<ImportPreview, String> {
    let settings = read_settings(&app)?;
    let notebook_path = notebook_path_from_settings(&settings)?;
    let source_content = fs::read_to_string(&source_path)
        .map_err(|err| format!("Failed to read source notebook {}: {err}", source_path))?;
    let existing_content = if notebook_path.exists() {
        fs::read_to_string(&notebook_path).map_err(|err| {
            format!(
                "Failed to read existing notebook {}: {err}",
                notebook_path.display()
            )
        })?
    } else {
        String::new()
    };

    Ok(import_preview(&existing_content, &source_content))
}

#[tauri::command]
fn export_notebook(app: AppHandle, destination_path: String) -> Result<ImportExportResult, String> {
    let settings = read_settings(&app)?;
    let notebook_path = notebook_path_from_settings(&settings)?;
    if !notebook_path.exists() {
        return Err(format!(
            "Notebook file not found. Expected path: {}",
            notebook_path.display()
        ));
    }

    let source_content = fs::read_to_string(&notebook_path).map_err(|err| {
        format!(
            "Failed to read notebook for export {}: {err}",
            notebook_path.display()
        )
    })?;
    let source_entries = split_sections(&source_content).len();

    let destination = PathBuf::from(destination_path);
    if let Some(parent) = destination.parent() {
        fs::create_dir_all(parent)
            .map_err(|err| format!("Failed to create export parent directory: {err}"))?;
    }
    fs::write(&destination, source_content)
        .map_err(|err| format!("Failed to write export file {}: {err}", destination.display()))?;

    Ok(ImportExportResult {
        mode: "export".to_string(),
        source_entries,
        affected_entries: source_entries,
        skipped_entries: 0,
        notebook_path: destination.display().to_string(),
    })
}

#[tauri::command]
fn import_notebook(
    app: AppHandle,
    source_path: String,
    mode: String,
) -> Result<ImportExportResult, String> {
    let settings = read_settings(&app)?;
    let notebook_path = notebook_path_from_settings(&settings)?;
    ensure_notebook_parent_exists(&notebook_path)?;

    let source_content = fs::read_to_string(&source_path)
        .map_err(|err| format!("Failed to read import source {}: {err}", source_path))?;
    let source_sections = split_sections(&source_content);
    let source_entries_count = source_sections.len();

    let mode_lower = mode.to_lowercase();
    if mode_lower == "replace" {
        fs::write(&notebook_path, source_content).map_err(|err| {
            format!(
                "Failed to replace notebook file {}: {err}",
                notebook_path.display()
            )
        })?;
        return Ok(ImportExportResult {
            mode: mode_lower,
            source_entries: source_entries_count,
            affected_entries: source_entries_count,
            skipped_entries: 0,
            notebook_path: notebook_path.display().to_string(),
        });
    }

    if mode_lower != "merge" {
        return Err("Import mode must be either 'replace' or 'merge'".to_string());
    }

    let existing_content = if notebook_path.exists() {
        fs::read_to_string(&notebook_path).map_err(|err| {
            format!(
                "Failed to read existing notebook {}: {err}",
                notebook_path.display()
            )
        })?
    } else {
        String::new()
    };
    let existing_sections = split_sections(&existing_content);

    let mut existing_titles: HashSet<String> = existing_sections
        .iter()
        .filter_map(|section| section_title(section))
        .map(|title| title.to_lowercase())
        .collect();

    let mut sections_to_add: Vec<String> = Vec::new();
    let mut skipped_entries = 0;
    for section in source_sections {
        let title = section_title(&section).map(|value| value.to_lowercase());
        let is_duplicate = title
            .as_ref()
            .map(|value| existing_titles.contains(value))
            .unwrap_or(false);
        if is_duplicate {
            skipped_entries += 1;
            continue;
        }
        if let Some(title_key) = title {
            existing_titles.insert(title_key);
        }
        sections_to_add.push(section);
    }
    let sections_to_add_count = sections_to_add.len();

    let mut merged_sections: Vec<String> = sections_to_add;
    merged_sections.extend(existing_sections);
    let merged_content = if merged_sections.is_empty() {
        String::new()
    } else {
        format!("{}\n", merged_sections.join("\n---\n"))
    };
    fs::write(&notebook_path, merged_content)
        .map_err(|err| format!("Failed to write merged notebook: {err}"))?;

    Ok(ImportExportResult {
        mode: mode_lower,
        source_entries: source_entries_count,
        affected_entries: sections_to_add_count,
        skipped_entries,
        notebook_path: notebook_path.display().to_string(),
    })
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_shell::init())
        .setup(|app| {
            if cfg!(debug_assertions) {
                app.handle().plugin(
                    tauri_plugin_log::Builder::default()
                        .level(log::LevelFilter::Info)
                        .build(),
                )?;
            }
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            load_config,
            save_config,
            get_notebook_path,
            load_saved_entries,
            query_word,
            save_entry,
            delete_entry,
            update_entry,
            compose_words,
            test_connection,
            preview_import,
            export_notebook,
            import_notebook
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
