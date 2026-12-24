import express from 'express';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { exec } from 'child_process';
import { promisify } from 'util';
import { GoogleGenAI } from '@google/genai';
import { AppraisalMapperAgentCore } from './packages/core/src/agent';
import { createOllamaAdapter, createOpenAIAdapter } from './packages/core/src/adapters';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const port = process.env.PORT || 3000;

app.use(express.json({ limit: '10mb' }));

const execAsync = promisify(exec);

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    service: 'appraisal-whisperer-standalone',
    hasApiKey: !!process.env.GEMINI_API_KEY,
    hasOpenAiApiKey: !!process.env.OPENAI_API_KEY,
  });
});

// Comprehensive Agent status and local model detection
app.get('/api/agent/status', async (req, res) => {
  let ollamaStatus: 'online' | 'offline' = 'offline';
  let availableModels: string[] = [];

  try {
    const ping = await fetch('http://localhost:11434/api/tags', { signal: AbortSignal.timeout(1200) });
    if (ping.ok) {
      ollamaStatus = 'online';
      const data: any = await ping.json();
      availableModels = (data.models || []).map((m: any) => m.name);
    }
  } catch {
    ollamaStatus = 'offline';
  }

  res.json({
    status: 'ready',
    providers: {
      offlineEngine: { ready: true, description: 'Deterministic SFL Lexicon & Syntactic Parser' },
      ollama: {
        status: ollamaStatus,
        endpoint: 'http://localhost:11434',
        models: availableModels,
      },
      gemini: {
        configured: !!process.env.GEMINI_API_KEY,
        model: 'gemini-2.5-pro',
      },
      openai: {
        configured: !!process.env.OPENAI_API_KEY,
        model: 'gpt-4o-mini',
      },
    },
  });
});

// Standalone SFL Appraisal Agent endpoint
app.post('/api/analyze', async (req, res) => {
  try {
    const {
      reviewText,
      artist = 'Subject',
      workTitle = 'Critique',
      genreOrDomain,
      provider = 'offline',
      model,
      ollamaEndpoint = 'http://localhost:11434',
    } = req.body;

    if (!reviewText || typeof reviewText !== 'string' || !reviewText.trim()) {
      return res.status(400).json({ error: 'reviewText is required and must not be empty.' });
    }

    let llmAdapter: any = undefined;

    if (provider === 'ollama') {
      llmAdapter = createOllamaAdapter({
        endpoint: ollamaEndpoint,
        model: model || 'llama3',
      });
    } else if (provider === 'openai') {
      llmAdapter = createOpenAIAdapter({
        model: model || 'gpt-4o-mini',
      });
    } else if (provider === 'gemini') {
      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) {
        throw new Error('GEMINI_API_KEY is not configured in environment secrets.');
      }
      const ai = new GoogleGenAI({ apiKey });
      llmAdapter = async (prompt: string, sys?: string) => {
        const geminiRes = await ai.models.generateContent({
          model: model || 'gemini-2.5-pro',
          contents: prompt,
          config: {
            systemInstruction: sys,
            temperature: 0.1,
          },
        });
        return geminiRes.text || '';
      };
    }

    const agent = new AppraisalMapperAgentCore({
      llm: llmAdapter,
      provider,
      model: model || (provider === 'offline' ? 'sfl-heuristic-v1' : 'default'),
    });

    const analysis = await agent.analyze({
      reviewText,
      artist,
      workTitle,
      genreOrDomain,
    });

    return res.json(analysis);
  } catch (error: any) {
    console.error('Analysis error:', error);
    return res.status(500).json({
      error: error.message || 'Failed to complete SFL analysis',
      fallbackAvailable: true,
    });
  }
});

// Real in-app CLI runner endpoint (executes the actual standalone CLI)
app.post('/api/run-cli-command', async (req, res) => {
  try {
    const { command = 'status' } = req.body;

    // Restrict to safe CLI commands
    const cleanCmd = command.trim();
    if (!cleanCmd.startsWith('analyze') && !cleanCmd.startsWith('test') && !cleanCmd.startsWith('status') && !cleanCmd.startsWith('help')) {
      return res.status(400).json({ error: 'Invalid command. Only analyze, test, status, and help are permitted.' });
    }

    const fullCommand = `npx tsx apps/cli/src/index.ts ${cleanCmd}`;
    const { stdout, stderr } = await execAsync(fullCommand, { timeout: 15000 });
    return res.json({ success: true, output: stdout, stderr });
  } catch (err: any) {
    return res.json({
      success: false,
      output: err.stdout || '',
      stderr: err.stderr || err.message,
    });
  }
});

// Real Python test execution endpoint
app.post('/api/run-python-tests', async (req, res) => {
  try {
    const { stdout, stderr } = await execAsync('python3 tests/run_tests.py');
    return res.json({ success: true, output: stdout, stderr });
  } catch (error: any) {
    return res.json({
      success: false,
      output: error.stdout || '',
      stderr: error.stderr || '',
      error: error.message,
    });
  }
});

// Diff generation endpoint using Gemini
app.post('/api/generate-diff', async (req, res) => {
  try {
    const { prompt, model = 'gemini-2.5-pro', systemInstruction } = req.body;

    if (!prompt) {
      return res.status(400).json({ error: 'Prompt is required' });
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return res.status(503).json({
        error: 'GEMINI_API_KEY is not configured in environment secrets. You can still test diffs using simulated tasks or paste external Playground diffs.',
        fallbackAvailable: true,
      });
    }

    const ai = new GoogleGenAI({ apiKey });

    let targetModel = model;
    if (targetModel === 'gemini-2.5-pro') {
      targetModel = 'gemini-2.5-pro';
    } else if (targetModel === 'gemini-3.8-flash' || targetModel === 'gemini-flash') {
      targetModel = 'gemini-3.8-flash';
    }

    const response = await ai.models.generateContent({
      model: targetModel,
      contents: prompt,
      config: {
        systemInstruction: systemInstruction || undefined,
        temperature: 0.1,
      },
    });

    const text = response.text || '';
    return res.json({ text, model: targetModel });
  } catch (error: any) {
    console.error('Gemini generation error:', error);
    return res.status(500).json({
      error: error.message || 'Failed to generate diff with Gemini',
      fallbackAvailable: true,
    });
  }
});

// Setup Vite middleware in dev or static files in production
async function startServer() {
  const isProduction = process.env.NODE_ENV === 'production';

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.resolve(__dirname, 'dist')));
    app.get('*', (req, res) => {
      res.sendFile(path.resolve(__dirname, 'dist', 'index.html'));
    });
  }

  app.listen(port, () => {
    console.log(`Server listening on port ${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
});
