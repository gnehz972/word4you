use crate::ai_client::AiClient;
use anyhow::{anyhow, Result};
use reqwest::Client;
use serde::{Deserialize, Serialize};

#[derive(Debug, Serialize)]
struct GeminiRequest {
    contents: Vec<Content>,
}

#[derive(Debug, Serialize)]
struct Content {
    parts: Vec<Part>,
}

#[derive(Debug, Serialize)]
struct Part {
    text: String,
}

#[derive(Debug, Deserialize)]
struct GeminiResponse {
    candidates: Vec<Candidate>,
}

#[derive(Debug, Deserialize)]
struct Candidate {
    content: ContentResponse,
}

#[derive(Debug, Deserialize)]
struct ContentResponse {
    parts: Vec<PartResponse>,
}

#[derive(Debug, Deserialize)]
struct PartResponse {
    text: String,
}

pub struct GeminiClient {
    client: Client,
    api_key: String,
    base_url: String,
}

impl GeminiClient {
    pub fn new(api_key: String, model_name: String) -> Self {
        let base_url = format!(
            "https://generativelanguage.googleapis.com/v1beta/models/{}:generateContent",
            model_name
        );
        Self {
            client: Client::new(),
            api_key,
            base_url,
        }
    }
}

#[async_trait::async_trait]
impl AiClient for GeminiClient {
    async fn generate(&self, prompt: &str) -> Result<String> {
        let gemini_response: GeminiResponse = self
            .request(prompt)
            .await?
            .json()
            .await
            .map_err(reqwest::Error::without_url)?;

        if let Some(candidate) = gemini_response.candidates.first() {
            if let Some(part) = candidate.content.parts.first() {
                return Ok(part.text.clone().trim().to_string());
            }
        }

        Err(anyhow!("No response received from Gemini API"))
    }

    async fn test_connection(&self) -> Result<()> {
        self.request("Hello").await?;
        Ok(())
    }
}

impl GeminiClient {
    async fn request(&self, prompt: &str) -> Result<reqwest::Response> {
        let request = GeminiRequest {
            contents: vec![Content {
                parts: vec![Part {
                    text: prompt.to_owned(),
                }],
            }],
        };
        Ok(self
            .client
            .post(&self.base_url)
            .timeout(std::time::Duration::from_secs(25))
            .query(&[("key", &self.api_key)])
            .json(&request)
            .send()
            .await
            .and_then(reqwest::Response::error_for_status)
            .map_err(reqwest::Error::without_url)?)
    }
}
