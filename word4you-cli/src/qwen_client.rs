use crate::ai_client::AiClient;
use anyhow::{anyhow, Result};
use reqwest::Client;
use serde::{Deserialize, Serialize};

#[derive(Debug, Serialize)]
struct QwenRequest {
    model: String,
    messages: Vec<Message>,
    temperature: f32,
    max_tokens: u32,
}

#[derive(Debug, Serialize)]
struct Message {
    role: String,
    content: String,
}

#[derive(Debug, Deserialize)]
struct QwenResponse {
    choices: Vec<Choice>,
    usage: Option<Usage>,
}

#[derive(Debug, Deserialize)]
struct Choice {
    message: MessageResponse,
    finish_reason: Option<String>,
}

#[derive(Debug, Deserialize)]
struct MessageResponse {
    content: String,
}

#[derive(Debug, Deserialize)]
struct Usage {
    total_tokens: Option<u32>,
    input_tokens: Option<u32>,
    output_tokens: Option<u32>,
}

pub struct QwenClient {
    pub client: Client,
    pub api_key: String,
    pub base_url: String,
    model_name: String,
}

impl QwenClient {
    pub fn new(api_key: String, model_name: String) -> Self {
        let base_url =
            "https://dashscope.aliyuncs.com/compatible-mode/v1/chat/completions".to_string();
        Self {
            client: Client::new(),
            api_key,
            base_url,
            model_name,
        }
    }
}

#[async_trait::async_trait]
impl AiClient for QwenClient {
    async fn generate(&self, prompt: &str) -> Result<String> {
        let qwen_response: QwenResponse = self
            .request(prompt, 1000)
            .await?
            .json()
            .await
            .map_err(reqwest::Error::without_url)?;

        if let Some(choice) = qwen_response.choices.first() {
            return Ok(choice.message.content.clone().trim().to_string());
        }

        Err(anyhow!("No response received from QWEN API"))
    }

    async fn test_connection(&self) -> Result<()> {
        self.request("Hello", 10).await?;
        Ok(())
    }
}

impl QwenClient {
    async fn request(&self, prompt: &str, max_tokens: u32) -> Result<reqwest::Response> {
        let request = QwenRequest {
            model: self.model_name.clone(),
            messages: vec![Message {
                role: "user".to_string(),
                content: prompt.to_owned(),
            }],
            temperature: 0.7,
            max_tokens,
        };

        Ok(self
            .client
            .post(&self.base_url)
            .timeout(std::time::Duration::from_secs(25))
            .bearer_auth(&self.api_key)
            .json(&request)
            .send()
            .await
            .and_then(reqwest::Response::error_for_status)
            .map_err(reqwest::Error::without_url)?)
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_qwen_client_creation() {
        let client = QwenClient::new("test_api_key".to_string(), "qwen-flash".to_string());

        assert_eq!(client.api_key, "test_api_key");
        assert_eq!(
            client.base_url,
            "https://dashscope.aliyuncs.com/compatible-mode/v1/chat/completions"
        );
    }
}
