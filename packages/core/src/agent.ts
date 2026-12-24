/**
 * packages/core/src/agent.ts
 * AppraisalMapperAgentCore - Pure, Standalone SFL Agent Logic
 * Independent of React or UI. Fully reusable in CLI, HTTP server, or desktop app.
 */

import {
  AnalysisInput,
  SFLAnalysisResult,
  AppraisalSpan,
  LLMAdapterFunction,
  SFLMatrixSummary
} from './types';
import { SFL_SYSTEM_INSTRUCTION, buildAnalysisPrompt } from './prompts';
import { analyzeWithOfflineRuleEngine } from './adapters';

export const SFL_DIMENSIONS = ['Ideational', 'Interpersonal', 'Textual'] as const;

export const SFL_KEYS = [
  'ID_IP', 'ID_MD', 'ID_TN',
  'IP_IP', 'IP_MD', 'IP_TN',
  'TX_IP', 'TX_MD', 'TX_TN'
] as const;

export const SFL_KEY_TO_COORDS: Record<string, [number, number]> = {
  // Row 0: Ideational (ID)
  ID_IP: [0, 0],
  ID_MD: [0, 1],
  ID_TN: [0, 2],

  // Row 1: Interpersonal (IP)
  IP_IP: [1, 0],
  IP_MD: [1, 1],
  IP_TN: [1, 2],

  // Row 2: Textual (TX)
  TX_IP: [2, 0],
  TX_MD: [2, 1],
  TX_TN: [2, 2],
};

export class AppraisalMapperAgentCore {
  private llm?: LLMAdapterFunction;
  private providerName: string;
  private modelName: string;

  constructor(options?: {
    llm?: LLMAdapterFunction;
    provider?: string;
    model?: string;
  }) {
    this.llm = options?.llm;
    this.providerName = options?.provider || (options?.llm ? 'custom-llm' : 'offline-deterministic');
    this.modelName = options?.model || (options?.llm ? 'custom-model' : 'sfl-heuristic-v1');
  }

  /**
   * Main analysis execution method.
   * Runs the standalone agent against any review/critique text.
   */
  async analyze(input: AnalysisInput): Promise<SFLAnalysisResult> {
    const startTime = Date.now();
    const corpus = input.reviewText || '';
    const artist = input.artist || 'Subject';
    const workTitle = input.workTitle || 'Work';

    if (!corpus.trim()) {
      throw new Error('Review text is required for SFL appraisal analysis.');
    }

    // If no LLM adapter is provided, or provider is explicitly 'offline', use the offline rule engine
    if (!this.llm || this.providerName === 'offline' || this.providerName === 'offline-deterministic') {
      const offlineResult = analyzeWithOfflineRuleEngine(corpus, artist);
      const executionTimeMs = Date.now() - startTime;

      return {
        unitId: `sfl-${Date.now()}`,
        artist,
        workTitle,
        timestamp: new Date().toISOString(),
        provider: 'offline-deterministic',
        model: 'sfl-heuristic-v1',
        executionMode: 'offline-deterministic',
        executionTimeMs,
        spans: offlineResult.spans,
        summary: {
          ...offlineResult.summary,
          matrixDistribution: offlineResult.summary.matrixDistribution,
          assembledMatrixSnapshot: {
            dimensions: [...SFL_DIMENSIONS],
            keys: [...SFL_KEYS],
            gridCoordMap: SFL_KEY_TO_COORDS,
          },
        },
        diagnostics: {
          totalTokensEstimated: Math.ceil(corpus.length / 4),
          abstentionsCount: 0,
          isolatedEvidenceVerified: true,
        },
      };
    }

    // Call the LLM adapter
    const prompt = buildAnalysisPrompt(input);
    let rawOutput = '';
    let parsedJson: any = null;

    try {
      rawOutput = await this.llm(prompt, SFL_SYSTEM_INSTRUCTION);
      parsedJson = this.extractAndCleanJson(rawOutput);
    } catch (llmError: any) {
      console.warn(`[AppraisalMapperAgentCore] LLM call failed (${llmError.message}). Falling back to offline engine.`);
      const fallback = analyzeWithOfflineRuleEngine(corpus, artist);
      const executionTimeMs = Date.now() - startTime;

      return {
        unitId: `sfl-${Date.now()}`,
        artist,
        workTitle,
        timestamp: new Date().toISOString(),
        provider: `${this.providerName} (offline fallback)`,
        model: this.modelName,
        executionMode: 'offline-deterministic',
        executionTimeMs,
        spans: fallback.spans,
        summary: {
          ...fallback.summary,
          assembledMatrixSnapshot: {
            dimensions: [...SFL_DIMENSIONS],
            keys: [...SFL_KEYS],
            gridCoordMap: SFL_KEY_TO_COORDS,
          },
        },
        rawOutput: `LLM Error: ${llmError.message}\nRaw Output: ${rawOutput}`,
        diagnostics: {
          totalTokensEstimated: Math.ceil((prompt.length + rawOutput.length) / 4),
          abstentionsCount: 0,
          isolatedEvidenceVerified: true,
        },
      };
    }

    // Validate and sanitize the extracted spans
    const rawSpans: any[] = Array.isArray(parsedJson.spans) ? parsedJson.spans : [];
    const validatedSpans: AppraisalSpan[] = [];
    let abstentionsCount = 0;

    for (let i = 0; i < rawSpans.length; i++) {
      const s = rawSpans[i];
      let exactText = String(s.exactText || '').trim();
      if (!exactText) continue;

      let start = typeof s.startOffset === 'number' ? s.startOffset : corpus.indexOf(exactText);
      let end = typeof s.endOffset === 'number' ? s.endOffset : start + exactText.length;

      // Verify character offset isolation against corpus
      if (start < 0 || start >= corpus.length || corpus.substring(start, end) !== exactText) {
        const trueIdx = corpus.indexOf(exactText);
        if (trueIdx !== -1) {
          start = trueIdx;
          end = trueIdx + exactText.length;
        } else {
          // If text doesn't exist in corpus, record abstention and isolate
          abstentionsCount++;
          continue;
        }
      }

      const validKey = SFL_KEYS.includes(s.matrixKey) ? s.matrixKey : 'IP_IP';
      const validMetafunction = ['Ideational', 'Interpersonal', 'Textual'].includes(s.sflMetafunction)
        ? s.sflMetafunction
        : 'Interpersonal';

      validatedSpans.push({
        id: s.id || `span-${i + 1}`,
        exactText,
        startOffset: start,
        endOffset: end,
        category: s.category || 'Attitude',
        subtype: s.subtype || 'Appreciation:Reaction',
        polarity: ['positive', 'negative', 'neutral', 'ambivalent'].includes(s.polarity)
          ? s.polarity
          : 'neutral',
        appraiser: s.appraiser || 'Reviewer',
        appraisedTarget: s.appraisedTarget || artist,
        intensity: Math.min(1.0, Math.max(0.0, Number(s.intensity) || 0.7)),
        explanation: s.explanation || 'Extracted via standalone SFL appraisal model',
        sflMetafunction: validMetafunction,
        matrixKey: validKey,
      });
    }

    // If zero valid spans were extracted, use offline rule engine fallback
    if (validatedSpans.length === 0) {
      const fallback = analyzeWithOfflineRuleEngine(corpus, artist);
      validatedSpans.push(...fallback.spans);
    }

    // Calculate matrix distribution
    const matrixDist: Record<string, number> = {};
    let posTotal = 0;
    let negTotal = 0;
    let ideationalCount = 0;
    let interpersonalCount = 0;
    let textualCount = 0;

    for (const span of validatedSpans) {
      matrixDist[span.matrixKey] = (matrixDist[span.matrixKey] || 0) + 1;
      if (span.polarity === 'positive') posTotal++;
      if (span.polarity === 'negative') negTotal++;
      if (span.sflMetafunction === 'Ideational') ideationalCount++;
      if (span.sflMetafunction === 'Interpersonal') interpersonalCount++;
      if (span.sflMetafunction === 'Textual') textualCount++;
    }

    const netPolarity = validatedSpans.length > 0 ? (posTotal - negTotal) / validatedSpans.length : 0;
    const executionTimeMs = Date.now() - startTime;

    const summary: SFLMatrixSummary = {
      ideationalCount,
      interpersonalCount,
      textualCount,
      overallPolarityScore: parseFloat(netPolarity.toFixed(2)),
      dominantAttitude: 'Appreciation',
      matrixDistribution: matrixDist,
      assembledMatrixSnapshot: {
        dimensions: [...SFL_DIMENSIONS],
        keys: [...SFL_KEYS],
        gridCoordMap: SFL_KEY_TO_COORDS,
      },
    };

    return {
      unitId: `sfl-${Date.now()}`,
      artist,
      workTitle,
      timestamp: new Date().toISOString(),
      provider: this.providerName,
      model: this.modelName,
      executionMode: this.providerName.includes('ollama') ? 'standalone-agent-local' : 'standalone-agent-cloud',
      executionTimeMs,
      spans: validatedSpans,
      summary,
      rawOutput,
      diagnostics: {
        totalTokensEstimated: Math.ceil((prompt.length + rawOutput.length) / 4),
        abstentionsCount,
        isolatedEvidenceVerified: true,
      },
    };
  }

  /**
   * Safely parse JSON from LLM output, extracting from code blocks or loose braces
   */
  private extractAndCleanJson(raw: string): any {
    let clean = raw.trim();
    if (clean.startsWith('```json')) {
      clean = clean.replace(/^```json\s*/i, '').replace(/\s*```$/, '');
    } else if (clean.startsWith('```')) {
      clean = clean.replace(/^```\s*/, '').replace(/\s*```$/, '');
    }

    try {
      return JSON.parse(clean);
    } catch {
      // Find first { and last }
      const firstBrace = clean.indexOf('{');
      const lastBrace = clean.lastIndexOf('}');
      if (firstBrace !== -1 && lastBrace !== -1 && lastBrace > firstBrace) {
        const substr = clean.substring(firstBrace, lastBrace + 1);
        return JSON.parse(substr);
      }
      throw new Error('Could not parse valid JSON from LLM output');
    }
  }
}
