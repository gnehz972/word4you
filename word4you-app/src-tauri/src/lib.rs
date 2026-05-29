use serde::{Deserialize, Serialize};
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

impl Default for AppSettings {
    fn default() -> Self {
        Self {
            ai_provider: "gemini".to_string(),
            gemini_api_key: String::new(),
            gemini_model_name: "gemini-2.5-flash-lite".to_string(),
            qwen_api_key: String::new(),
            qwen_model_name: "qwen-flash".to_string(),
            vocabulary_base_dir: "~".to_string(),
            git_enabled: false,
            git_remote_url: String::new(),
        }
    }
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
        return Ok(AppSettings::default());
    }

    let raw = fs::read_to_string(&path)
        .map_err(|err| format!("Failed to read settings file {}: {err}", path.display()))?;
    serde_json::from_str::<AppSettings>(&raw).map_err(|err| {
        format!(
            "Failed to parse settings file {} as JSON: {err}",
            path.display()
        )
    })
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

async fn run_word4you_sidecar(
    app: AppHandle,
    args: Vec<String>,
    settings: AppSettings,
) -> Result<String, String> {
    let output = app
        .shell()
        .sidecar("word4you")
        .map_err(|err| format!("Failed to create sidecar command: {err}"))?
        .args(args)
        .envs(settings_env(&settings))
        .output()
        .await
        .map_err(|err| format!("Failed to execute sidecar: {err}"))?;

    let stdout = String::from_utf8_lossy(&output.stdout).trim().to_string();
    let stderr = String::from_utf8_lossy(&output.stderr).trim().to_string();
    if output.status.success() {
        Ok(stdout)
    } else if !stderr.is_empty() {
        Err(stderr)
    } else if !stdout.is_empty() {
        Err(stdout)
    } else {
        Err("Word4You sidecar failed without output".to_string())
    }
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
async fn query_word(app: AppHandle, text: String) -> Result<String, String> {
    let settings = read_settings(&app)?;
    run_word4you_sidecar(app, vec!["query".to_string(), text, "--raw".to_string()], settings).await
}

#[tauri::command]
async fn save_entry(app: AppHandle, content: String) -> Result<String, String> {
    let settings = read_settings(&app)?;
    run_word4you_sidecar(app, vec!["save".to_string(), content], settings).await
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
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
            query_word,
            save_entry
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
