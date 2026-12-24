/**
 * packages/server/src/index.ts
 * Standalone Local HTTP API Server for Appraisal Whisperer
 * Wraps @appraisal-whisperer/core with local endpoints.
 */

import express, { Request, Response } from 'express';
import { AppraisalMapperAgentCore } from '../../core/src/agent';
import { createOllamaAdapter, createOpenAIAdapter } from '../../core/src/adapters';
import { GoogleGenAI } from '@google/genai';

export function createApp() {
  const app = express();
  app.use(express.json({ limit: '10mb' }));

  // CORS for local development
  app.use((req, res, next) => {
    res.header('Access-Control-Allow-Origin', '*');
    res.header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.header('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept, Authorization');
    if (req.method === 'OPTIONS') {
      return res.sendStatus(200);
    }
    next();
  });

  // Health and Agent readiness
  app.get('/api/health', (req: Request, res: Response) => {
    res.json({
      status: 'ok',
      service: 'appraisal-whisperer-server',
      version: '1.0.0',
      hasGeminiApiKey: !!process.env.GEMINI_API_KEY,
      hasOpenAiApiKey: !!process.env.OPENAI_API_KEY,
    });
  });

  // Comprehensive agent status
  app.get('/api/agent/status', async (req: Request, res: Response) => {
    let ollamaStatus = 'offline';
    let availableModels: string[] = [];

    try {
      const ping = await fetch('http://localhost:11434/api/tags', { signal: AbortSignal.timeout(1200) });
      if (ping.ok) {
        ollamaStatus = 'online';
        const data: any = await ping.json();
        availableModels = (data.models || []).map((m: any) => m.name);
      }
    } catch {
      ollamaStatus = 'unreachable';
    }

    res.json({
      status: 'ready',
      providers: {
        offlineEngine: { ready: true, description: 'Deterministic SFL Lexicon & Parser' },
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

  // Main SFL Appraisal Analysis endpoint
  app.post('/api/analyze', async (req: Request, res: Response) => {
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
          throw new Error('GEMINI_API_KEY is not configured in server environment.');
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
      console.error('[POST /api/analyze Error]:', error);
      return res.status(500).json({
        error: error.message || 'Analysis failed',
        fallbackAvailable: true,
      });
    }
  });

  return app;
}

// Standalone execution if started directly
if (process.env.STANDALONE_SERVER === 'true') {
  const port = process.env.SERVER_PORT || 8787;
  const app = createApp();
  app.listen(port, () => {
    console.log(`Appraisal Whisperer standalone API server listening on http://localhost:${port}`);
  });
}
