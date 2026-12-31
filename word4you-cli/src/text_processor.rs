use crate::ai_client::{AiClient, AiProvider};
use crate::cli_contract::{Composition, Definition, GitOutcome};
use crate::config::Config;
use crate::gemini_client::GeminiClient;
use crate::notebook::{self, Mutation};
use crate::qwen_client::QwenClient;
use crate::utils::{classify_input, validate_text, InputClassification, InputType};
use crate::{model_content, prompt_templates};
use anyhow::Result;
use console::{style, Term};
use dialoguer::Select;
use termimad::*;

pub struct TextProcessor {
    ai_client: Box<dyn AiClient>,
    config: Config,
}

impl TextProcessor {
    pub fn new(config: Config) -> Result<Self> {
        let provider = config
            .ai_provider
            .parse::<AiProvider>()
            .map_err(|_| anyhow::anyhow!("AI provider must be gemini or qwen."))?;
        let ai_client: Box<dyn AiClient> = match provider {
            AiProvider::Qwen => {
                if config.qwen_api_key.trim().is_empty() {
                    anyhow::bail!("Qwen API key is not configured.");
                }
                Box::new(QwenClient::new(
                    config.qwen_api_key.clone(),
                    config.qwen_model_name.clone(),
                ))
            }
            AiProvider::Gemini => {
                if config.gemini_api_key.trim().is_empty() {
                    anyhow::bail!("Gemini API key is not configured.");
                }
                Box::new(GeminiClient::new(
                    config.gemini_api_key.clone(),
                    config.gemini_model_name.clone(),
                ))
            }
        };

        Ok(Self { ai_client, config })
    }

    pub async fn process_text(&self, term: &Term, text: &str) -> Result<()> {
        // Validate input text
        validate_text(text)?;

        // Classify the input (language and type)
        let classification = classify_input(text);

        {
            let lang_str = match classification.language {
                crate::utils::Language::English => "English",
                crate::utils::Language::Chinese => "Chinese",
                crate::utils::Language::Mixed => "Mixed",
            };
            let type_str = match classification.input_type {
                InputType::Word => "word",
                InputType::Phrase => "phrase",
                InputType::Sentence => "sentence",
            };

            term.write_line(&format!(
                "🔍 Processing {} {}: {}",
                lang_str, type_str, text
            ))?;
            term.write_line(&format!(
                "🤖 Querying {} API...",
                self.config.ai_provider.to_uppercase()
            ))?;
        }

        let mut explanation = self.explain(text, &classification).await?.markdown;

        // Display the explanation with beautiful markdown rendering
        let content_type = match classification.input_type {
            InputType::Word => "Word",
            InputType::Phrase => "Phrase",
            InputType::Sentence => "Sentence",
        };

        term.write_line(&format!("\n📖 {} Explanation:", content_type))?;
        term.write_line(&style("=".repeat(50)).blue().to_string())?;

        // Create a markdown skin for beautiful rendering
        let skin = make_skin();

        // Render the markdown
        let rendered_text = FmtText::from(&skin, &explanation, None);
        term.write_line(&rendered_text.to_string())?;

        term.write_line(&style("=".repeat(50)).blue().to_string())?;

        // Ask for user confirmation with options
        loop {
            term.write_line("\nChoose an action:")?;
            term.write_line(
                format!(
                    "{} - Save to vocabulary notebook",
                    style("s").green().to_string()
                )
                .as_str(),
            )?;
            term.write_line(format!("{} - Skip this text", style("k").red().to_string()).as_str())?;
            term.write_line(
                format!(
                    "{} - Regenerate explanation",
                    style("r").yellow().to_string()
                )
                .as_str(),
            )?;
            term.write_line("")?;

            let choices = vec!["s", "k", "r"];
            let selection = Select::new()
                .with_prompt("Enter your choice")
                .items(&choices)
                .default(0)
                .interact()?;

            match selection {
                0 => {
                    // Save to vocabulary notebook using the shared method
                    mutate_for_terminal(&self.config, term, Mutation::Save(&explanation))?;
                    return Ok(());
                }
                1 => {
                    // Skip
                    term.write_line("✔️ Text explanation skipped.")?;
                    return Ok(());
                }
                2 => {
                    // Regenerate explanation
                    term.write_line("🔄 Regenerating explanation...")?;
                    explanation = self.explain(text, &classification).await?.markdown;

                    term.write_line(&format!("\n📖 New {} Explanation:", content_type))?;
                    term.write_line(&style("=".repeat(50)).blue().to_string())?;

                    // Render the new markdown
                    let rendered_text = FmtText::from(&skin, &explanation, None);
                    term.write_line(&rendered_text.to_string())?;

                    term.write_line(&style("=".repeat(50)).blue().to_string())?;
                    continue; // Ask again
                }

                _ => {
                    term.write_line("❓ Invalid choice. Please try again.")?;
                    continue;
                }
            }
        }
    }

    pub async fn explain(
        &self,
        text: &str,
        classification: &InputClassification,
    ) -> Result<Definition> {
        let output = self
            .ai_client
            .generate(&prompt_templates::explanation(text, classification))
            .await?;
        Ok(model_content::definition(
            text,
            &classification.input_type,
            &output,
        )?)
    }

    pub async fn test_api_connection(&self) -> Result<()> {
        self.ai_client.test_connection().await
    }

    pub async fn compose_sentence(&self, word1: &str, word2: &str) -> Result<Composition> {
        let output = self
            .ai_client
            .generate(&prompt_templates::composition(word1, word2))
            .await?;
        Ok(model_content::composition(word1, word2, &output)?)
    }
}

pub fn mutate_for_terminal(config: &Config, term: &Term, mutation: Mutation<'_>) -> Result<()> {
    let outcome = notebook::apply(
        config,
        mutation,
        |message| println!("{message}"),
        Some(term.clone()),
    )?;
    term.write_line("✅ Successfully changed vocabulary notebook locally")?;
    term.write_line(match &outcome {
        GitOutcome::Disabled => "ℹ️ Git operations disabled (GIT_ENABLED=false)",
        GitOutcome::Committed => "✅ Successfully committed changes locally",
        GitOutcome::Synced => "✅ Successfully synchronized vocabulary notebook",
        GitOutcome::Failed { warning } => warning,
    })?;
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    struct Fixture;

    #[async_trait::async_trait]
    impl AiClient for Fixture {
        async fn generate(&self, prompt: &str) -> Result<String> {
            let (instructions, input) = prompt.rsplit_once("\nInput: ").unwrap();
            assert!(instructions.contains("Return only one JSON object"));
            let input: serde_json::Value = serde_json::from_str(input)?;
            if input["text"] == "韧性" {
                assert!(instructions.contains("Translate into English"));
                Ok(r#"{"translation":"Resilience","definition":"Ability to recover."}"#.into())
            } else if input["word1"] == "stay" && input["word2"] == "calm" {
                Ok(r#"{"english":"It helps to stay calm when a plan changes.","chinese":"计划有变时保持冷静很有帮助。"}"#.into())
            } else {
                Ok("not JSON".into())
            }
        }

        async fn test_connection(&self) -> Result<()> {
            Ok(())
        }
    }

    #[tokio::test]
    async fn generates_structured_content_for_query_and_compose() {
        let processor = TextProcessor {
            ai_client: Box::new(Fixture),
            config: Config {
                ai_provider: "gemini".into(),
                gemini_api_key: String::new(),
                gemini_model_name: String::new(),
                qwen_api_key: String::new(),
                qwen_model_name: String::new(),
                vocabulary_notebook_file: String::new(),
                git_enabled: false,
                git_remote_url: None,
            },
        };
        let text = "韧性";
        let result = processor
            .explain(text, &classify_input(text))
            .await
            .unwrap();
        assert_eq!(result.translation, "Resilience");
        assert_eq!(
            result.markdown,
            "## 韧性\n\n> Ability to recover.\n\n**Resilience**"
        );
        let result = processor.compose_sentence("stay", "calm").await.unwrap();
        assert_eq!(result.chinese, "计划有变时保持冷静很有帮助。");
        assert!(matches!(
            processor.compose_sentence("not", "recognized").await,
            Err(err) if err.is::<model_content::InvalidModelContent>()
        ));
    }
}

fn make_skin() -> MadSkin {
    let mut skin = MadSkin::default();

    // Configure colors for different markdown elements
    skin.set_headers_fg(rgb(255, 187, 0));
    skin.bold.set_fg(rgb(255, 187, 0));
    skin.italic.set_fg(rgb(215, 255, 135));
    skin.bullet = StyledChar::from_fg_char(rgb(255, 187, 0), '•');
    skin.quote_mark = StyledChar::from_fg_char(rgb(0, 187, 255), '│');
    skin.quote_mark.set_fg(rgb(0, 187, 255));
    skin.inline_code.set_fg(rgb(255, 119, 119));
    skin.inline_code.set_bg(rgb(40, 44, 52));
    skin.code_block.set_bg(rgb(40, 44, 52));
    skin.code_block.set_fg(rgb(255, 119, 119));

    skin
}
