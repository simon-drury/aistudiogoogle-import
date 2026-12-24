/**
 * packages/core/src/types.ts
 * Core types for the Standalone SFL (Systemic Functional Linguistics) Appraisal Mapper Agent
 * Based on Martin & White (2005) Appraisal Theory & Hallidayan Metafunctions
 */

export type AppraisalCategory = 'Attitude' | 'Engagement' | 'Graduation';

// Attitude: Affect (emotions), Judgement (ethics/behavior), Appreciation (aesthetic evaluation)
export type AttitudeSubtype =
  | 'Affect:Happiness'
  | 'Affect:Security'
  | 'Affect:Satisfaction'
  | 'Affect:Inclination'
  | 'Judgement:Normality'
  | 'Judgement:Capacity'
  | 'Judgement:Tenacity'
  | 'Judgement:Veracity'
  | 'Judgement:Propriety'
  | 'Appreciation:Reaction'
  | 'Appreciation:Composition'
  | 'Appreciation:Valuation';

export type Polarity = 'positive' | 'negative' | 'neutral' | 'ambivalent';

// Engagement: Monogloss (bare assertion) vs Heterogloss (dialogic)
export type EngagementType =
  | 'Monogloss'
  | 'Heterogloss:Expand:Entertain'
  | 'Heterogloss:Expand:Attribute'
  | 'Heterogloss:Contract:Proclaim'
  | 'Heterogloss:Contract:Disclaim';

// Graduation: Force (intensity/quantity) and Focus (prototypicality)
export type GraduationType =
  | 'Force:Intensity:Raise'
  | 'Force:Intensity:Lower'
  | 'Force:Quantification'
  | 'Focus:Sharpen'
  | 'Focus:Soften';

export interface AppraisalSpan {
  id: string;
  exactText: string;
  startOffset: number;
  endOffset: number;
  category: AppraisalCategory;
  subtype: AttitudeSubtype | EngagementType | GraduationType;
  polarity: Polarity;
  appraiser: string; // e.g. "Reviewer", "Narrator", "Quoted Artist"
  appraisedTarget: string; // The entity or phenomenon evaluated
  intensity: number; // 0.0 to 1.0
  explanation: string;
  sflMetafunction: 'Ideational' | 'Interpersonal' | 'Textual';
  matrixKey: 'ID_IP' | 'ID_MD' | 'ID_TN' | 'IP_IP' | 'IP_MD' | 'IP_TN' | 'TX_IP' | 'TX_MD' | 'TX_TN';
}

export interface AnalysisInput {
  reviewText: string;
  artist?: string;
  workTitle?: string;
  genreOrDomain?: string;
  options?: {
    detectEngagement?: boolean;
    detectGraduation?: boolean;
    strictOffsetValidation?: boolean;
    abstainOnAmbiguity?: boolean;
  };
}

export interface SFLMatrixSummary {
  ideationalCount: number;
  interpersonalCount: number;
  textualCount: number;
  overallPolarityScore: number; // -1.0 to +1.0
  dominantAttitude: 'Affect' | 'Judgement' | 'Appreciation';
  matrixDistribution: Record<string, number>;
  assembledMatrixSnapshot: {
    dimensions: [string, string, string];
    keys: string[];
    gridCoordMap: Record<string, [number, number]>;
  };
}

export interface SFLAnalysisResult {
  unitId: string;
  artist: string;
  workTitle: string;
  timestamp: string;
  provider: string;
  model: string;
  executionMode: 'standalone-agent-local' | 'standalone-agent-cloud' | 'offline-deterministic';
  executionTimeMs: number;
  spans: AppraisalSpan[];
  summary: SFLMatrixSummary;
  rawOutput?: string;
  diagnostics?: {
    totalTokensEstimated?: number;
    abstentionsCount: number;
    isolatedEvidenceVerified: boolean;
  };
}

export type LLMAdapterFunction = (prompt: string, systemInstruction?: string) => Promise<string>;

export interface ModelProviderConfig {
  provider: 'ollama' | 'gemini' | 'openai' | 'offline';
  model?: string;
  ollamaEndpoint?: string; // defaults to http://localhost:11434
  apiKey?: string;
  temperature?: number;
}
