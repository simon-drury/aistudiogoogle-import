# Appraisal Whisperer Desktop App (Tauri)

This folder contains the native desktop packaging harness for **Appraisal Whisperer**. It compiles the React UI and the standalone SFL agent into a lightweight native desktop binary with zero browser dependency.

## Features
- **Native OS Binary**: Ships as a single `.app` (macOS), `.exe` (Windows), or `.AppImage` / `.deb` (Linux).
- **Embedded Local LLM Access**: Directly calls local Ollama (`http://localhost:11434`) without browser CORS restrictions.
- **Offline Capable**: Runs completely disconnected from the Internet when using Ollama or the built-in deterministic SFL heuristic engine.
- **Memory Footprint**: ~30-40 MB RAM (fraction of Electron).

## Quick Build Steps

### 1. Prerequisites
- **Node.js** (v18+)
- **Rust & Cargo**: [Install Rust](https://rustup.rs/)

### 2. Development Mode
From the project root:
```bash
npm run build
npx tauri dev
```

### 3. Production Compilation
To build single-file installer / executable:
```bash
npx tauri build
```

Generated binaries will be in:
- macOS: `apps/desktop/src-tauri/target/release/bundle/dmg/` or `macos/`
- Windows: `apps/desktop/src-tauri/target/release/bundle/msi/` or `nsis/`
- Linux: `apps/desktop/src-tauri/target/release/bundle/appimage/` or `deb/`
