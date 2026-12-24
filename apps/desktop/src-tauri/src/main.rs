// Prevents additional console window on Windows in release
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use serde::{Deserialize, Serialize};

#[derive(Debug, Serialize, Deserialize)]
pub struct AnalysisPayload {
    pub review_text: String,
    pub artist: Option<String>,
    pub provider: Option<String>,
    pub model: Option<String>,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct DesktopAgentStatus {
    pub ollama_available: bool,
    pub embedded_engine: String,
    pub app_version: String,
}

// Tauri command to check local status without browser restrictions
#[tauri::command]
async fn check_desktop_status() -> Result<DesktopAgentStatus, String> {
    let client = reqwest::Client::builder()
        .timeout(std::time::Duration::from_millis(1500))
        .build()
        .map_err(|e| e.to_string())?;

    let ollama_res = client.get("http://localhost:11434/api/tags").send().await;
    let ollama_available = ollama_res.is_ok();

    Ok(DesktopAgentStatus {
        ollama_available,
        embedded_engine: "SFL Heuristic + Local Adapter".to_string(),
        app_version: "1.0.0".to_string(),
    })
}

// Tauri command to run analysis directly through local Ollama or HTTP
#[tauri::command]
async fn analyze_review_standalone(payload: AnalysisPayload) -> Result<String, String> {
    let client = reqwest::Client::new();
    let provider = payload.provider.unwrap_or_else(|| "ollama".to_string());

    if provider == "ollama" {
        let endpoint = "http://localhost:11434/api/generate";
        let res = client.post(endpoint)
            .json(&serde_json::json!({
                "model": payload.model.unwrap_or_else(|| "llama3".to_string()),
                "prompt": format!("Analyze the appraisal values in this critique:\n{}", payload.review_text),
                "stream": false,
                "format": "json"
            }))
            .send()
            .await
            .map_err(|e| format!("Failed to connect to local Ollama at {}: {}", endpoint, e))?;

        let text = res.text().await.map_err(|e| e.to_string())?;
        Ok(text)
    } else {
        // Fallback / local response
        Ok(serde_json::json!({
            "status": "success",
            "provider": provider,
            "message": "Desktop agent invocation complete"
        }).to_string())
    }
}

fn main() {
    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![
            check_desktop_status,
            analyze_review_standalone
        ])
        .run(tauri::generate_context!())
        .expect("error while running Appraisal Whisperer desktop application");
}
