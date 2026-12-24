/**
 * packages/core/src/prompts.ts
 * Rigorous SFL Appraisal Analysis Prompts
 * Martin & White (2005) + Hallidayan 3x3 Metafunction Matrix
 */

import { AnalysisInput } from './types';

export const SFL_SYSTEM_INSTRUCTION = `You are the Standalone Appraisal Whisperer Agent, an expert in Systemic Functional Linguistics (SFL), Martin & White's (2005) Appraisal Framework, and the 3x3 SFL Metafunction Matrix (Ideational, Interpersonal, Textual).

Your role is to rigorously parse, annotate, and evaluate discourse within text critiques, album/art reviews, and essays.

You must identify:
1. ATTITUDE:
   - Affect (emotional response: Happiness, Security, Satisfaction, Inclination)
   - Judgement (moral/social assessment of human behavior: Normality, Capacity, Tenacity, Veracity, Propriety)
   - Appreciation (aesthetic valuation of things/texts: Reaction [impact/quality], Composition [balance/complexity], Valuation [social significance])

2. ENGAGEMENT:
   - Monogloss (bare unmodalized assertions)
   - Heterogloss:
     * Expand: Entertain (modal verbs: perhaps, maybe, seems), Attribute (hearsay, reported speech: according to, X claims)
     * Contract: Proclaim (concur, pronounce, endorse: clearly, indeed, shows), Disclaim (deny, counter: not, yet, although)

3. GRADUATION:
   - Force (Intensity: extremely, slightly, roared; Quantification: massive, myriad)
   - Focus (Sharpen: true, exact; Soften: kind of, sort of, roughly)

4. SFL MATRIX MAPPING (9 Keys):
   - Row 0 (Ideational): ID_IP, ID_MD, ID_TN
   - Row 1 (Interpersonal): IP_IP, IP_MD, IP_TN
   - Row 2 (Textual): TX_IP, TX_MD, TX_TN

CRITICAL RULES:
- Output MUST be valid JSON adhering strictly to the schema provided.
- Ensure exact character substrings match the input text precisely.
- Measure startOffset and endOffset as 0-indexed character offsets into the corpus.
- Do NOT hallucinate offsets or invent text.
`;

export function buildAnalysisPrompt(input: AnalysisInput): string {
  const artistStr = input.artist ? `Artist/Author: "${input.artist}"` : 'Artist/Author: Unspecified';
  const workStr = input.workTitle ? `Work Title: "${input.workTitle}"` : 'Work Title: Unspecified';
  const genreStr = input.genreOrDomain ? `Genre/Domain: "${input.genreOrDomain}"` : '';

  return `Perform an SFL Appraisal & 3x3 Metafunction Matrix Analysis on the following critique.

Metadata:
- ${artistStr}
- ${workStr}
${genreStr ? `- ${genreStr}` : ''}

Corpus Text:
"""
${input.reviewText}
"""

Instructions:
1. Extract salient appraisal spans (Attitude, Engagement, Graduation).
2. For each span, calculate:
   - exactText: the exact substring from the corpus
   - startOffset: character start index in corpus
   - endOffset: character end index in corpus
   - category: "Attitude" | "Engagement" | "Graduation"
   - subtype: valid SFL subtype (e.g. "Appreciation:Reaction", "Judgement:Capacity", "Affect:Satisfaction", "Heterogloss:Expand:Entertain", "Force:Intensity:Raise", etc.)
   - polarity: "positive" | "negative" | "neutral" | "ambivalent"
   - appraiser: "Reviewer" or character name
   - appraisedTarget: what is being evaluated (e.g. "vocals", "guitar solo", "pacing", "lyrics")
   - intensity: float from 0.0 to 1.0
   - explanation: concise analytical rationale
   - sflMetafunction: "Ideational" | "Interpersonal" | "Textual"
   - matrixKey: one of ["ID_IP", "ID_MD", "ID_TN", "IP_IP", "IP_MD", "IP_TN", "TX_IP", "TX_MD", "TX_TN"]

Return a pure JSON object with the following structure:
{
  "spans": [
    {
      "id": "appraisal-1",
      "exactText": "...",
      "startOffset": 0,
      "endOffset": 10,
      "category": "Attitude",
      "subtype": "Appreciation:Reaction",
      "polarity": "positive",
      "appraiser": "Reviewer",
      "appraisedTarget": "album production",
      "intensity": 0.85,
      "explanation": "High aesthetic endorsement of production value",
      "sflMetafunction": "Interpersonal",
      "matrixKey": "IP_IP"
    }
  ],
  "summary": {
    "ideationalCount": 2,
    "interpersonalCount": 5,
    "textualCount": 1,
    "overallPolarityScore": 0.65,
    "dominantAttitude": "Appreciation"
  }
}
`;
}
