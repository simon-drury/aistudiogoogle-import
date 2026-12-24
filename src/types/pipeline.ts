/**
 * Types and interfaces for the 3x3 Matrix Pipeline
 * Dimensions: Ideational / Interpersonal / Textual
 */

export type MatrixDimension = 'Ideational' | 'Interpersonal' | 'Textual';

export type ElementKey =
  | 'ID_IP'
  | 'ID_MD'
  | 'ID_TN'
  | 'IP_IP'
  | 'IP_MD'
  | 'IP_TN'
  | 'TX_IP'
  | 'TX_MD'
  | 'TX_TN';

export interface Coordinate {
  row: number; // 0: Ideational, 1: Interpersonal, 2: Textual
  col: number; // 0: Ideational, 1: Interpersonal, 2: Textual
}

export interface RawEvidenceItem {
  evidence_id: string;
  start_offset: number;
  end_offset: number;
  exact_text: string;
  // Any extra properties (which must NOT be read directly to respect evidence isolation)
  raw_annotator_notes?: string;
  span_counts?: number;
  untrusted_cached_position?: string;
  untrusted_whitespace_flag?: boolean;
}

export interface ClassificationRecord {
  unit_id: string;
  corpus: string;
  raw_evidence: RawEvidenceItem[];
  metadata?: Record<string, any>;
  has_marker_dependency?: boolean;
}

export interface ElementRegistry {
  version: string;
  rules: Record<string, any>;
  abstain_markers?: string[];
}

export interface ClassificationResult {
  key: ElementKey;
  category: string;
  assessment_status: 'assessed_ok' | 'assessed_abstain' | 'failed';
  evidence_ids_used: string[];
  unresolved_dependencies: string[];
  evidence_observation: {
    start_offset: number;
    end_offset: number;
    exact_text: string;
    has_whitespace_after: boolean;
    derived_position: { start: number; end: number };
  } | null;
  provisional_interpretation: {
    inferred_valence: number;
    confidence: number;
    notes?: string;
  } | null;
}

export interface AssembledCell {
  key: ElementKey;
  coords: [number, number];
  category: string;
  assessment_status: string;
  evidence_ids_used: string[];
  unresolved_dependencies: string[];
  evidence_observation: any;
  provisional_interpretation: any;
}

export interface AssembledMatrix {
  unit_id: string;
  cells: Record<ElementKey, AssembledCell>;
  grid: (AssembledCell | null)[][]; // 3x3
  reference_vector_supplied: boolean;
  vector_magnitude: number;
  total_abstentions: number;
  timestamp: string;
}

export interface VirtualFile {
  path: string;
  name: string;
  language: string;
  content: string;
  initialContent: string;
}

export interface PytestResult {
  name: string;
  description: string;
  status: 'passed' | 'failed' | 'skipped';
  durationMs: number;
  failureMessage?: string;
  log?: string;
}

export interface TestSuiteRun {
  total: number;
  passed: number;
  failed: number;
  skipped: number;
  durationMs: number;
  results: PytestResult[];
  rawPytestOutput: string;
  timestamp: string;
}

export interface DiffHunk {
  oldStart: number;
  oldCount: number;
  newStart: number;
  newCount: number;
  header: string;
  lines: {
    type: 'add' | 'del' | 'context';
    content: string;
    oldLine?: number;
    newLine?: number;
  }[];
}

export interface ParsedDiff {
  filePath: string;
  oldPath: string;
  newPath: string;
  hunks: DiffHunk[];
  rawDiff: string;
  addedCount: number;
  deletedCount: number;
}

export interface DiffConstraintAudit {
  isSingleDiffBlock: boolean;
  noProseOrChatter: boolean;
  isMinimalHunk: boolean;
  targetsValidFile: boolean;
  scorePercent: number;
  findings: {
    label: string;
    passed: boolean;
    detail: string;
  }[];
}
