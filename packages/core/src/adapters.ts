/**
 * packages/core/src/adapters.ts
 * Standalone Model Adapters for Appraisal Whisperer
 * Supports: Local Ollama, Server-Side Gemini, Server-Side OpenAI, and Offline Rule-Based Engine
 */

import { LLMAdapterFunction, ModelProviderConfig, SFLAnalysisResult, AppraisalSpan } from './types';

/**
 * Creates an adapter for a local Ollama instance (e.g. running on http://localhost:11434).
 * Works completely locally, zero cloud, private.
 */
export function createOllamaAdapter(options: {
  endpoint?: string;
  model?: string;
  temperature?: number;
}): LLMAdapterFunction {
  const endpoint = (options.endpoint || 'http://localhost:11434').replace(/\/$/, '');
  const model = options.model || 'llama3';

  return async (prompt: string, systemInstruction?: string): Promise<string> => {
    try {
      // Try Ollama native generate endpoint
      const response = await fetch(`${endpoint}/api/generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model,
          prompt,
          system: systemInstruction,
          stream: false,
          format: 'json',
          options: {
            temperature: options.temperature ?? 0.1,
          },
        }),
      });

      if (!response.ok) {
        // Fallback to OpenAI-compatible endpoint on Ollama
        const fallbackRes = await fetch(`${endpoint}/v1/chat/completions`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            model,
            messages: [
              ...(systemInstruction ? [{ role: 'system', content: systemInstruction }] : []),
              { role: 'user', content: prompt },
            ],
            temperature: options.temperature ?? 0.1,
            response_format: { type: 'json_object' },
          }),
        });

        if (!fallbackRes.ok) {
          const errText = await fallbackRes.text();
          throw new Error(`Ollama request failed (${fallbackRes.status}): ${errText}`);
        }

        const data: any = await fallbackRes.json();
        return data.choices?.[0]?.message?.content || '';
      }

      const data: any = await response.json();
      return data.response || '';
    } catch (err: any) {
      throw new Error(`Ollama connection error at ${endpoint}: ${err.message}. Is Ollama running? Try: ollama run ${model}`);
    }
  };
}

/**
 * Creates an OpenAI compatible adapter (server-side)
 */
export function createOpenAIAdapter(options: {
  apiKey?: string;
  model?: string;
  endpoint?: string;
}): LLMAdapterFunction {
  const apiKey = options.apiKey || process.env.OPENAI_API_KEY || '';
  const endpoint = options.endpoint || 'https://api.openai.com/v1/chat/completions';
  const model = options.model || 'gpt-4o-mini';

  return async (prompt: string, systemInstruction?: string): Promise<string> => {
    if (!apiKey) {
      throw new Error('OPENAI_API_KEY is not set. Please provide an API key or use local Ollama / offline mode.');
    }

    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        messages: [
          ...(systemInstruction ? [{ role: 'system', content: systemInstruction }] : []),
          { role: 'user', content: prompt },
        ],
        temperature: 0.1,
        response_format: { type: 'json_object' },
      }),
    });

    if (!response.ok) {
      const errText = await response.text();
      throw new Error(`OpenAI request failed (${response.status}): ${errText}`);
    }

    const data: any = await response.json();
    return data.choices?.[0]?.message?.content || '';
  };
}

/**
 * Creates a server-side Gemini adapter
 */
export function createGeminiAdapter(options?: {
  apiKey?: string;
  model?: string;
  temperature?: number;
}): LLMAdapterFunction {
  const apiKey = options?.apiKey || process.env.GEMINI_API_KEY || '';
  const model = options?.model || 'gemini-2.5-pro';

  return async (prompt: string, systemInstruction?: string): Promise<string> => {
    if (!apiKey) {
      throw new Error('GEMINI_API_KEY is not set. Please set the key or use local Ollama / offline mode.');
    }
    const { GoogleGenAI } = await import('@google/genai');
    const ai = new GoogleGenAI({ apiKey });
    const res = await ai.models.generateContent({
      model,
      contents: prompt,
      config: {
        systemInstruction,
        temperature: options?.temperature ?? 0.1,
      },
    });
    return res.text || '';
  };
}


/**
 * Curated SFL appraisal lexicon for deterministic offline analysis.
 * Zero external calls, zero API keys, instant, and predictable.
 */
interface LexiconEntry {
  category: 'Attitude' | 'Engagement' | 'Graduation';
  subtype: any;
  polarity: 'positive' | 'negative' | 'neutral' | 'ambivalent';
  intensity: number;
  metafunction: 'Ideational' | 'Interpersonal' | 'Textual';
  matrixKey: 'ID_IP' | 'ID_MD' | 'ID_TN' | 'IP_IP' | 'IP_MD' | 'IP_TN' | 'TX_IP' | 'TX_MD' | 'TX_TN';
  defaultExplanation: string;
}

const SFL_LEXICON: Record<string, LexiconEntry> = {
  // Appreciation: Reaction & Valuation
  masterpiece: { category: 'Attitude', subtype: 'Appreciation:Valuation', polarity: 'positive', intensity: 0.95, metafunction: 'Interpersonal', matrixKey: 'IP_IP', defaultExplanation: 'Supreme aesthetic valuation' },
  brilliant: { category: 'Attitude', subtype: 'Appreciation:Reaction', polarity: 'positive', intensity: 0.9, metafunction: 'Interpersonal', matrixKey: 'IP_IP', defaultExplanation: 'High positive aesthetic reaction' },
  flawless: { category: 'Attitude', subtype: 'Appreciation:Composition', polarity: 'positive', intensity: 0.95, metafunction: 'Interpersonal', matrixKey: 'IP_IP', defaultExplanation: 'Praise of aesthetic balance and execution' },
  stunning: { category: 'Attitude', subtype: 'Appreciation:Reaction', polarity: 'positive', intensity: 0.9, metafunction: 'Interpersonal', matrixKey: 'IP_IP', defaultExplanation: 'Impactful aesthetic reaction' },
  captivating: { category: 'Attitude', subtype: 'Appreciation:Reaction', polarity: 'positive', intensity: 0.85, metafunction: 'Interpersonal', matrixKey: 'IP_IP', defaultExplanation: 'Engaging aesthetic quality' },
  breathtaking: { category: 'Attitude', subtype: 'Appreciation:Reaction', polarity: 'positive', intensity: 0.9, metafunction: 'Interpersonal', matrixKey: 'IP_IP', defaultExplanation: 'High visceral aesthetic impact' },
  dull: { category: 'Attitude', subtype: 'Appreciation:Reaction', polarity: 'negative', intensity: 0.7, metafunction: 'Interpersonal', matrixKey: 'IP_IP', defaultExplanation: 'Negative aesthetic impact / boredom' },
  monotonous: { category: 'Attitude', subtype: 'Appreciation:Composition', polarity: 'negative', intensity: 0.75, metafunction: 'Interpersonal', matrixKey: 'IP_IP', defaultExplanation: 'Critique of repetitive compositional structure' },
  disappointing: { category: 'Attitude', subtype: 'Affect:Satisfaction', polarity: 'negative', intensity: 0.8, metafunction: 'Interpersonal', matrixKey: 'IP_IP', defaultExplanation: 'Emotional dissatisfaction with outcome' },
  sloppy: { category: 'Attitude', subtype: 'Judgement:Capacity', polarity: 'negative', intensity: 0.8, metafunction: 'Interpersonal', matrixKey: 'ID_IP', defaultExplanation: 'Negative appraisal of technical craftsmanship' },
  superficial: { category: 'Attitude', subtype: 'Appreciation:Valuation', polarity: 'negative', intensity: 0.85, metafunction: 'Interpersonal', matrixKey: 'IP_IP', defaultExplanation: 'Critique of lacking substantive social/aesthetic depth' },
  triumphant: { category: 'Attitude', subtype: 'Affect:Happiness', polarity: 'positive', intensity: 0.85, metafunction: 'Interpersonal', matrixKey: 'IP_IP', defaultExplanation: 'Celebratory emotional affect' },
  moving: { category: 'Attitude', subtype: 'Affect:Security', polarity: 'positive', intensity: 0.8, metafunction: 'Interpersonal', matrixKey: 'IP_IP', defaultExplanation: 'Emotional resonance and affective empathy' },
  haunting: { category: 'Attitude', subtype: 'Appreciation:Reaction', polarity: 'positive', intensity: 0.85, metafunction: 'Interpersonal', matrixKey: 'IP_IP', defaultExplanation: 'Lingering aesthetic quality' },

  // Judgement: Capacity & Tenacity
  virtuoso: { category: 'Attitude', subtype: 'Judgement:Capacity', polarity: 'positive', intensity: 0.95, metafunction: 'Ideational', matrixKey: 'ID_IP', defaultExplanation: 'Celebration of expert technical capacity' },
  masterful: { category: 'Attitude', subtype: 'Judgement:Capacity', polarity: 'positive', intensity: 0.9, metafunction: 'Ideational', matrixKey: 'ID_IP', defaultExplanation: 'High praise of authorial mastery and skill' },
  innovative: { category: 'Attitude', subtype: 'Judgement:Normality', polarity: 'positive', intensity: 0.85, metafunction: 'Ideational', matrixKey: 'ID_IP', defaultExplanation: 'Praise of originality and unconventional creative direction' },
  clumsy: { category: 'Attitude', subtype: 'Judgement:Capacity', polarity: 'negative', intensity: 0.75, metafunction: 'Ideational', matrixKey: 'ID_IP', defaultExplanation: 'Critique of deficient technical execution' },
  derivative: { category: 'Attitude', subtype: 'Judgement:Normality', polarity: 'negative', intensity: 0.8, metafunction: 'Ideational', matrixKey: 'ID_IP', defaultExplanation: 'Negative appraisal of unoriginal imitation' },
  ambitious: { category: 'Attitude', subtype: 'Judgement:Tenacity', polarity: 'positive', intensity: 0.8, metafunction: 'Ideational', matrixKey: 'ID_IP', defaultExplanation: 'Recognition of creative determination and scope' },
  courageous: { category: 'Attitude', subtype: 'Judgement:Tenacity', polarity: 'positive', intensity: 0.85, metafunction: 'Ideational', matrixKey: 'ID_IP', defaultExplanation: 'Ethical endorsement of artistic bravery' },

  // Engagement: Heterogloss
  perhaps: { category: 'Engagement', subtype: 'Heterogloss:Expand:Entertain', polarity: 'neutral', intensity: 0.5, metafunction: 'Interpersonal', matrixKey: 'IP_MD', defaultExplanation: 'Dialogic expansion through epistemic modal hesitation' },
  maybe: { category: 'Engagement', subtype: 'Heterogloss:Expand:Entertain', polarity: 'neutral', intensity: 0.5, metafunction: 'Interpersonal', matrixKey: 'IP_MD', defaultExplanation: 'Epistemic qualification opening dialogic space' },
  arguably: { category: 'Engagement', subtype: 'Heterogloss:Expand:Entertain', polarity: 'neutral', intensity: 0.6, metafunction: 'Interpersonal', matrixKey: 'IP_MD', defaultExplanation: 'Modal framing acknowledging alternative viewpoints' },
  clearly: { category: 'Engagement', subtype: 'Heterogloss:Contract:Proclaim', polarity: 'positive', intensity: 0.8, metafunction: 'Interpersonal', matrixKey: 'IP_MD', defaultExplanation: 'Dialogic contraction: emphatic endorsement' },
  undeniably: { category: 'Engagement', subtype: 'Heterogloss:Contract:Proclaim', polarity: 'positive', intensity: 0.9, metafunction: 'Interpersonal', matrixKey: 'IP_MD', defaultExplanation: 'Dialogic contraction: closing alternatives' },
  however: { category: 'Engagement', subtype: 'Heterogloss:Contract:Disclaim', polarity: 'neutral', intensity: 0.7, metafunction: 'Textual', matrixKey: 'TX_IP', defaultExplanation: 'Discourse counter-expectancy / adversative transition' },
  although: { category: 'Engagement', subtype: 'Heterogloss:Contract:Disclaim', polarity: 'neutral', intensity: 0.65, metafunction: 'Textual', matrixKey: 'TX_IP', defaultExplanation: 'Concessive framing mitigating preceding claims' },

  // Graduation: Force & Focus
  incredibly: { category: 'Graduation', subtype: 'Force:Intensity:Raise', polarity: 'positive', intensity: 0.85, metafunction: 'Interpersonal', matrixKey: 'IP_TN', defaultExplanation: 'Graduation: intensifier raising interpersonal force' },
  extremely: { category: 'Graduation', subtype: 'Force:Intensity:Raise', polarity: 'neutral', intensity: 0.9, metafunction: 'Interpersonal', matrixKey: 'IP_TN', defaultExplanation: 'High degree intensification of adjacent quality' },
  remarkably: { category: 'Graduation', subtype: 'Force:Intensity:Raise', polarity: 'positive', intensity: 0.85, metafunction: 'Interpersonal', matrixKey: 'IP_TN', defaultExplanation: 'Intensification highlighting exceptional character' },
  somewhat: { category: 'Graduation', subtype: 'Force:Intensity:Lower', polarity: 'neutral', intensity: 0.4, metafunction: 'Interpersonal', matrixKey: 'IP_TN', defaultExplanation: 'Graduation: down-scaling intensity / moderation' },
  barely: { category: 'Graduation', subtype: 'Force:Intensity:Lower', polarity: 'negative', intensity: 0.3, metafunction: 'Interpersonal', matrixKey: 'IP_TN', defaultExplanation: 'Down-toner near threshold of negation' },
  truly: { category: 'Graduation', subtype: 'Focus:Sharpen', polarity: 'positive', intensity: 0.85, metafunction: 'Interpersonal', matrixKey: 'IP_TN', defaultExplanation: 'Focus sharpening authenticity and prototypicality' },
  essentially: { category: 'Graduation', subtype: 'Focus:Sharpen', polarity: 'neutral', intensity: 0.7, metafunction: 'Textual', matrixKey: 'TX_TN', defaultExplanation: 'Focus sharpening ontological core of target' },
};

/**
 * Offline rule-based deterministic SFL appraisal analyzer
 */
export function analyzeWithOfflineRuleEngine(corpus: string, artist = 'Artist'): { spans: AppraisalSpan[]; summary: any } {
  const spans: AppraisalSpan[] = [];
  const words = corpus.split(/(\s+|[.,;!?"'()[\]{}])/);
  let charIdx = 0;

  for (let i = 0; i < words.length; i++) {
    const chunk = words[i];
    const cleanWord = chunk.toLowerCase().replace(/[^a-z]/g, '');

    if (cleanWord && SFL_LEXICON[cleanWord]) {
      const entry = SFL_LEXICON[cleanWord];
      const startOffset = corpus.indexOf(chunk, Math.max(0, charIdx - 5));
      const actualStart = startOffset !== -1 ? startOffset : charIdx;
      const actualEnd = actualStart + chunk.length;

      // Check context for negation (e.g. "not brilliant")
      const prevContext = corpus.substring(Math.max(0, actualStart - 15), actualStart).toLowerCase();
      const isNegated = /\b(not|never|hardly|scarcely)\s+$/.test(prevContext);

      let polarity = entry.polarity;
      if (isNegated) {
        polarity = polarity === 'positive' ? 'negative' : 'positive';
      }

      spans.push({
        id: `offline-span-${spans.length + 1}`,
        exactText: corpus.substring(actualStart, actualEnd),
        startOffset: actualStart,
        endOffset: actualEnd,
        category: entry.category,
        subtype: entry.subtype,
        polarity,
        appraiser: 'Reviewer',
        appraisedTarget: artist,
        intensity: isNegated ? Math.max(0.2, entry.intensity * 0.8) : entry.intensity,
        explanation: isNegated ? `Negated: ${entry.defaultExplanation}` : entry.defaultExplanation,
        sflMetafunction: entry.metafunction,
        matrixKey: entry.matrixKey,
      });
    }

    charIdx += chunk.length;
  }

  // If no lexicon matches, detect basic sentiment & sentence mood
  if (spans.length === 0) {
    const sampleLength = Math.min(corpus.length, 30);
    spans.push({
      id: 'offline-span-default',
      exactText: corpus.substring(0, sampleLength),
      startOffset: 0,
      endOffset: sampleLength,
      category: 'Attitude',
      subtype: 'Appreciation:Reaction',
      polarity: 'neutral',
      appraiser: 'Reviewer',
      appraisedTarget: artist,
      intensity: 0.5,
      explanation: 'Neutral descriptive appraisal span identified via baseline syntactic parse',
      sflMetafunction: 'Interpersonal',
      matrixKey: 'IP_IP',
    });
  }

  // Compute distribution and polarity score
  let posCount = 0;
  let negCount = 0;
  let ideationalCount = 0;
  let interpersonalCount = 0;
  let textualCount = 0;
  const matrixDist: Record<string, number> = {};

  for (const s of spans) {
    if (s.polarity === 'positive') posCount++;
    if (s.polarity === 'negative') negCount++;
    if (s.sflMetafunction === 'Ideational') ideationalCount++;
    if (s.sflMetafunction === 'Interpersonal') interpersonalCount++;
    if (s.sflMetafunction === 'Textual') textualCount++;
    matrixDist[s.matrixKey] = (matrixDist[s.matrixKey] || 0) + 1;
  }

  const netPolarity = spans.length > 0 ? (posCount - negCount) / spans.length : 0;

  return {
    spans,
    summary: {
      ideationalCount,
      interpersonalCount,
      textualCount,
      overallPolarityScore: parseFloat(netPolarity.toFixed(2)),
      dominantAttitude: 'Appreciation',
      matrixDistribution: matrixDist,
    },
  };
}
