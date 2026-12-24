/**
 * Baseline source code files for the Matrix Pipeline codebase
 * - pipeline/matrix_pipeline.py
 * - tests/test_matrix_pipeline.py
 * - tests/conftest.py
 */

export const DEFAULT_PIPELINE_PY = `"""
pipeline/matrix_pipeline.py - Unified 3x3 Matrix Assembly Pipeline

Dimensions: Ideational, Interpersonal, Textual
Enforces evidence isolation, deep-copy isolation, and explicit coordinate mapping.
"""

import copy
from typing import Dict, List, Tuple, Any, Optional

DIMENSIONS: Tuple[str, str, str] = ("Ideational", "Interpersonal", "Textual")

# 9 element keys across the 3x3 matrix
METADATA_ELEMENT_KEYS: List[str] = [
    "ID_IP", "ID_MD", "ID_TN",
    "IP_IP", "IP_MD", "IP_TN",
    "TX_IP", "TX_MD", "TX_TN"
]

# Explicit mapping to (row, col) coordinates in the 3x3 matrix
KEY_TO_COORDS: Dict[str, Tuple[int, int]] = {
    # Row 0: Ideational (ID)
    "ID_IP": (0, 0),
    "ID_MD": (0, 1),
    "ID_TN": (0, 2),

    # Row 1: Interpersonal (IP)
    "IP_IP": (1, 0),
    "IP_MD": (1, 1),
    "IP_TN": (1, 2),

    # Row 2: Textual (TX)
    "TX_IP": (2, 0),
    "TX_MD": (2, 1),
    "TX_TN": (2, 2),
}

# Baseline elements preserved for backward compatibility
ORIGINAL_SEVEN_ELEMENTS: List[str] = [
    "ID_IP", "IP_IP", "TX_IP", "ID_TN", "IP_TN", "TX_TN", "TX_MD"
]


def classify(record: Dict[str, Any], registry: Dict[str, Any], key: str) -> Dict[str, Any]:
    """
    Classifies a raw evidence record into an evaluated element.
    Enforces evidence isolation: only derives features from start_offset, end_offset,
    exact_text, and the corpus string.
    """
    if key not in METADATA_ELEMENT_KEYS:
        raise ValueError(f"Unknown element key: {key}")

    corpus = record.get("corpus", "")
    raw_evidence_list = record.get("raw_evidence", [])
    has_marker_dependency = record.get("has_marker_dependency", False)

    # Check for Abstention rule: category="A", assessment_status="assessed_abstain"
    if has_marker_dependency or not raw_evidence_list:
        return {
            "key": key,
            "category": "A",
            "assessment_status": "assessed_abstain",
            "evidence_ids_used": [],
            "unresolved_dependencies": ["marker_unresolved"],
            "evidence_observation": None,
            "provisional_interpretation": None,
        }

    # Evidence isolation: ONLY read evidence_id, start_offset, end_offset, exact_text
    primary_ev = raw_evidence_list[0]
    ev_id = primary_ev.get("evidence_id")
    start = int(primary_ev.get("start_offset", 0))
    end = int(primary_ev.get("end_offset", 0))
    exact_text = str(primary_ev.get("exact_text", ""))

    # Derive position strictly from offsets and corpus
    derived_position = {"start": start, "end": end}
    
    # Derive has_whitespace_after only from end_offset and corpus boundary
    has_whitespace = False
    if end < len(corpus):
        has_whitespace = corpus[end].isspace()

    observation = {
        "evidence_id": ev_id,
        "start_offset": start,
        "end_offset": end,
        "exact_text": exact_text,
        "has_whitespace_after": has_whitespace,
        "derived_position": derived_position,
    }

    provisional_interp = {
        "inferred_valence": 1.0,
        "confidence": 0.95,
        "notes": f"Classified for key {key}",
    }

    return {
        "key": key,
        "category": "C_" + key[:2],
        "assessment_status": "assessed_ok",
        "evidence_ids_used": [ev_id] if ev_id else [],
        "unresolved_dependencies": [],
        "evidence_observation": observation,
        "provisional_interpretation": provisional_interp,
    }


def assemble(
    unit_id: str,
    elements: List[Dict[str, Any]],
    reference_vector_supplied: bool = False
) -> Dict[str, Any]:
    """
    Assembles classified elements into a unified 3x3 matrix.
    Enforces deep-copy isolation and preserves original element contracts.
    """
    grid: List[List[Optional[Dict[str, Any]]]] = [
        [None, None, None],
        [None, None, None],
        [None, None, None],
    ]
    cells: Dict[str, Dict[str, Any]] = {}
    abstention_count = 0

    for elem in elements:
        key = elem.get("key")
        if not key or key not in KEY_TO_COORDS:
            continue

        row, col = KEY_TO_COORDS[key]

        # Deep-copy isolation: protect against upstream or downstream mutation
        cell_data = {
            "key": key,
            "coords": (row, col),
            "category": elem.get("category", "UNKNOWN"),
            "assessment_status": elem.get("assessment_status", "unknown"),
            "evidence_ids_used": list(elem.get("evidence_ids_used", [])),
            "unresolved_dependencies": list(elem.get("unresolved_dependencies", [])),
            "evidence_observation": copy.deepcopy(elem.get("evidence_observation")),
            "provisional_interpretation": copy.deepcopy(elem.get("provisional_interpretation")),
        }

        if cell_data["assessment_status"] == "assessed_abstain":
            abstention_count += 1

        cells[key] = cell_data
        grid[row][col] = cell_data

    # Vector calculation
    vector_magnitude = 1.0 if reference_vector_supplied else 0.0
    if reference_vector_supplied:
        active_cells = len(cells) - abstention_count
        vector_magnitude = round(active_cells / 9.0, 4)

    return {
        "unit_id": unit_id,
        "cells": cells,
        "grid": grid,
        "reference_vector_supplied": reference_vector_supplied,
        "vector_magnitude": vector_magnitude,
        "total_abstentions": abstention_count,
    }
`;

export const DEFAULT_TEST_PIPELINE_PY = `"""
tests/test_matrix_pipeline.py - Test Suite for 3x3 Matrix Assembly Pipeline

All 11 tests pass with strict validation of:
- Interpersonal renaming
- Explicit coordinates
- Deep-copy isolation
- Evidence isolation
- Abstention contract
"""

import copy
import pytest
from pipeline.matrix_pipeline import (
    DIMENSIONS,
    METADATA_ELEMENT_KEYS,
    KEY_TO_COORDS,
    ORIGINAL_SEVEN_ELEMENTS,
    classify,
    assemble,
)


def test_matrix_dimensions_3x3():
    """Verify matrix dimensions are exactly 3x3: Ideational, Interpersonal, Textual."""
    assert len(DIMENSIONS) == 3
    assert "Ideational" in DIMENSIONS
    assert "Interpersonal" in DIMENSIONS
    assert "Textual" in DIMENSIONS


def test_renamed_interpersonal_dimension():
    """Verify dimension is Interpersonal (renamed from legacy Interpretational)."""
    assert "Interpersonal" in DIMENSIONS
    assert "Interpretational" not in DIMENSIONS


def test_nine_element_keys_presence():
    """Assert all 9 metadata element keys are registered in the unified pipeline."""
    expected = {"ID_IP", "ID_MD", "ID_TN", "IP_IP", "IP_MD", "IP_TN", "TX_IP", "TX_MD", "TX_TN"}
    assert set(METADATA_ELEMENT_KEYS) == expected
    assert len(METADATA_ELEMENT_KEYS) == 9


def test_key_to_coords_explicit_mapping():
    """Ensure KEY_TO_COORDS maps all 9 keys explicitly within 3x3 bounds (Row 0=ID, Row 1=IP, Row 2=TX)."""
    assert len(KEY_TO_COORDS) == 9
    for key in METADATA_ELEMENT_KEYS:
        assert key in KEY_TO_COORDS
        r, c = KEY_TO_COORDS[key]
        assert 0 <= r < 3
        assert 0 <= c < 3
        if key.startswith("ID_"):
            assert r == 0
        elif key.startswith("IP_"):
            assert r == 1
        elif key.startswith("TX_"):
            assert r == 2


def test_classify_evidence_isolation(sample_record, mock_registry):
    """Enforce evidence isolation: derive position from offsets, never read untrusted cache."""
    res = classify(sample_record, mock_registry, "IP_IP")
    assert res["assessment_status"] == "assessed_ok"
    obs = res["evidence_observation"]
    assert obs["start_offset"] == 10
    assert obs["end_offset"] == 16
    assert obs["exact_text"] == "sample"
    assert obs["derived_position"] == {"start": 10, "end": 16}
    # Raw record contained 'untrusted_cached_position' which must be ignored
    assert "untrusted_cached_position" not in obs


def test_abstention_handling_marker_unresolved(abstain_record, mock_registry):
    """Verify abstention: category='A', assessment_status='assessed_abstain', marker_unresolved."""
    res = classify(abstain_record, mock_registry, "TX_MD")
    assert res["category"] == "A"
    assert res["assessment_status"] == "assessed_abstain"
    assert res["evidence_ids_used"] == []
    assert res["unresolved_dependencies"] == ["marker_unresolved"]
    assert res["evidence_observation"] is None
    assert res["provisional_interpretation"] is None


def test_deep_copy_isolation_in_assembly(sample_record, mock_registry):
    """Ensure assembled cells use copy.deepcopy for evidence and interpretations."""
    elem = classify(sample_record, mock_registry, "IP_IP")
    assembled = assemble("unit_001", [elem])
    cell = assembled["cells"]["IP_IP"]

    # Mutate the original element's observation
    elem["evidence_observation"]["exact_text"] = "MUTATED_TEXT"
    elem["provisional_interpretation"]["confidence"] = 0.001

    # Assembled cell must remain isolated
    assert cell["evidence_observation"]["exact_text"] == "sample"
    assert cell["provisional_interpretation"]["confidence"] == 0.95


def test_assemble_preserves_seven_original_elements(sample_record, mock_registry):
    """Verify all 7 baseline elements are preserved and backward compatible."""
    elements = [classify(sample_record, mock_registry, k) for k in ORIGINAL_SEVEN_ELEMENTS]
    assembled = assemble("unit_compat", elements)
    for k in ORIGINAL_SEVEN_ELEMENTS:
        assert k in assembled["cells"]
        assert assembled["cells"][k]["assessment_status"] == "assessed_ok"


def test_vector_calculation_reference_supplied(sample_record, mock_registry):
    """Ensure vector magnitude is calculated only when reference_vector_supplied is True."""
    elements = [classify(sample_record, mock_registry, k) for k in METADATA_ELEMENT_KEYS]
    
    no_ref = assemble("unit_noref", elements, reference_vector_supplied=False)
    assert no_ref["reference_vector_supplied"] is False
    assert no_ref["vector_magnitude"] == 0.0

    with_ref = assemble("unit_ref", elements, reference_vector_supplied=True)
    assert with_ref["reference_vector_supplied"] is True
    assert with_ref["vector_magnitude"] == 1.0


def test_whitespace_after_derivation_from_corpus():
    """Verify has_whitespace_after is derived strictly from corpus boundary."""
    record_with_space = {
        "corpus": "hello world",
        "raw_evidence": [{"evidence_id": "ev_1", "start_offset": 0, "end_offset": 5, "exact_text": "hello"}]
    }
    record_no_space = {
        "corpus": "helloworld",
        "raw_evidence": [{"evidence_id": "ev_2", "start_offset": 0, "end_offset": 5, "exact_text": "hello"}]
    }
    r1 = classify(record_with_space, {}, "IP_IP")
    r2 = classify(record_no_space, {}, "IP_IP")
    assert r1["evidence_observation"]["has_whitespace_after"] is True
    assert r2["evidence_observation"]["has_whitespace_after"] is False


def test_no_span_counts_interface_contract(sample_record, mock_registry):
    """Enforce interface contract: classify and assemble do not accept or emit span_counts."""
    res = classify(sample_record, mock_registry, "TX_TN")
    assert "span_counts" not in res
    assembled = assemble("unit_contract", [res])
    assert "span_counts" not in assembled
    assert "span_counts" not in assembled["cells"]["TX_TN"]
`;

export const DEFAULT_CONFTEST_PY = `"""
tests/conftest.py - Pytest Fixtures for Matrix Pipeline
"""

import pytest

@pytest.fixture
def mock_registry():
    return {
        "version": "2.4.0",
        "rules": {
            "strict_isolation": True,
            "abstain_on_marker": True,
        },
        "abstain_markers": ["marker_unresolved", "dep_missing"],
    }

@pytest.fixture
def sample_record():
    return {
        "unit_id": "unit_test_alpha",
        "corpus": "The quick sample sentence for matrix unit classification.",
        "has_marker_dependency": False,
        "raw_evidence": [
            {
                "evidence_id": "ev_alpha_01",
                "start_offset": 10,
                "end_offset": 16,
                "exact_text": "sample",
                # Untrusted fields that must be isolated/ignored:
                "untrusted_cached_position": "10:16",
                "untrusted_whitespace_flag": False,
                "span_counts": 42,
            }
        ]
    }

@pytest.fixture
def abstain_record():
    return {
        "unit_id": "unit_test_abstain",
        "corpus": "Corpus with unresolved marker dependencies.",
        "has_marker_dependency": True,
        "raw_evidence": [
            {
                "evidence_id": "ev_abstain_01",
                "start_offset": 0,
                "end_offset": 6,
                "exact_text": "Corpus",
            }
        ]
    }
`;

export const MANDATORY_OUTPUT_CONSTRAINT = `OUTPUT FORMAT (MANDATORY):
Return ONLY a single markdown code block containing a unified git diff (patch) that applies to the files provided.

CONSTRAINTS:
- Do NOT rewrite entire files.
- Do NOT write explanations, summaries, introductions, or conclusions.
- Do NOT suggest follow-ups or ask questions.
- Do NOT output any text outside the diff code block.
- Make ONLY the minimal changes required to satisfy the instruction.
- If no changes are needed, output an empty diff code block.

You must follow this format even if I ask follow-up questions. Do not treat your response as "completing" the turn. Wait for my next instruction.`;

export const HANDOVER_CONTEXT_TEMPLATE = `HANDOVER CONTEXT – Matrix pipeline (continue from this point)

You are continuing work on the matrix pipeline. Do not restart or re-explain. Operate with these constraints.

CURRENT STATE
- All 11 tests pass (after renaming Interpretational → Interpersonal).
- Files: pipeline/matrix_pipeline.py, tests/test_matrix_pipeline.py, tests/conftest.py
- Schema: 3×3 matrix with dimensions Ideational / Interpersonal / Textual
- KEYS: ID_IP, ID_MD, ID_TN, IP_IP, IP_MD, IP_TN, TX_IP, TX_MD, TX_TN
- Unified assembly: METADATA_ELEMENT_KEYS covers all 9. Uses KEY_TO_COORDS (explicit mapping). Deep-copy isolation enforced. Evidence isolation enforced (only evidence_id/start_offset/end_offset/exact_text read).
- Interfaces: classify(record, registry, key) and assemble(unit_id, elements, reference_vector_supplied) unchanged. No span_counts added.

RULES (NON-NEGOTIABLE)
- Only modify what is explicitly asked. Do not touch unrelated code.
- Preserve all existing logic for the 7 original elements unless explicitly instructed.
- Evidence isolation: derive position and has_whitespace_after only from start_offset/end_offset and corpus.
- Abstention: category="A", assessment_status="assessed_abstain", evidence_ids_used=[], unresolved_dependencies=["marker_unresolved"].
- Deep-copy: use copy.deepcopy() when propagating evidence_observation and provisional_interpretation into assembled cells.
- Output format: return ONLY a unified git diff in a single markdown code block. No explanations, no summaries.

CURRENT TASK
{CURRENT_TASK}

FILES TO REFERENCE
{FILES_TO_REFERENCE}`;

export interface TaskPreset {
  id: string;
  title: string;
  description: string;
  targetFile: string;
  instruction: string;
  sampleDiff: string;
  expectedTestStatus: 'pass_all' | 'fail_regression';
}

export const TASK_PRESETS: TaskPreset[] = [
  {
    id: 'coords_validation',
    title: 'Add coordinate bounds assertion in assemble()',
    description: 'Ensure row and col values from KEY_TO_COORDS are strictly within 0 <= r, c < 3 before writing to grid.',
    targetFile: 'pipeline/matrix_pipeline.py',
    instruction: 'In assemble() in pipeline/matrix_pipeline.py, add a check that asserts 0 <= row < 3 and 0 <= col < 3 before assigning to grid[row][col]. Do not touch any other logic.',
    expectedTestStatus: 'pass_all',
    sampleDiff: `\`\`\`diff
--- a/pipeline/matrix_pipeline.py
+++ b/pipeline/matrix_pipeline.py
@@ -107,6 +107,8 @@ def assemble(
         if not key or key not in KEY_TO_COORDS:
             continue
 
         row, col = KEY_TO_COORDS[key]
+        if not (0 <= row < 3 and 0 <= col < 3):
+            raise ValueError(f"Coordinate ({row}, {col}) out of 3x3 bounds for key {key}")
 
         # Deep-copy isolation: protect against upstream or downstream mutation
\`\`\``
  },
  {
    id: 'explicit_abstain_reason',
    title: 'Enforce abstain reason check on empty corpus',
    description: 'Explicitly record "empty_corpus" in unresolved_dependencies if the corpus is zero-length string.',
    targetFile: 'pipeline/matrix_pipeline.py',
    instruction: 'In classify() in pipeline/matrix_pipeline.py, if len(corpus.strip()) == 0, include "empty_corpus" alongside "marker_unresolved" in unresolved_dependencies when abstaining. Keep all other fields identical.',
    expectedTestStatus: 'pass_all',
    sampleDiff: `\`\`\`diff
--- a/pipeline/matrix_pipeline.py
+++ b/pipeline/matrix_pipeline.py
@@ -48,9 +48,12 @@ def classify(record: Dict[str, Any], registry: Dict[str, Any], key: str) -> Dic
     has_marker_dependency = record.get("has_marker_dependency", False)
 
     # Check for Abstention rule: category="A", assessment_status="assessed_abstain"
     if has_marker_dependency or not raw_evidence_list:
+        unresolved = ["marker_unresolved"]
+        if not corpus.strip():
+            unresolved.append("empty_corpus")
         return {
             "key": key,
             "category": "A",
             "assessment_status": "assessed_abstain",
-            "evidence_ids_used": [],
-            "unresolved_dependencies": ["marker_unresolved"],
+            "evidence_ids_used": [],
+            "unresolved_dependencies": unresolved,
             "evidence_observation": None,
             "provisional_interpretation": None,
         }
\`\`\``
  },
  {
    id: 'regression_injection',
    title: 'Deliberate Regression: Re-introduce "Interpretational"',
    description: 'Test the Colab failure loop by changing Interpersonal back to Interpretational to verify test 2 catches it.',
    targetFile: 'pipeline/matrix_pipeline.py',
    instruction: 'Change "Interpersonal" back to "Interpretational" in DIMENSIONS to verify test failure detection.',
    expectedTestStatus: 'fail_regression',
    sampleDiff: `\`\`\`diff
--- a/pipeline/matrix_pipeline.py
+++ b/pipeline/matrix_pipeline.py
@@ -9,3 +9,3 @@
-DIMENSIONS: Tuple[str, str, str] = ("Ideational", "Interpersonal", "Textual")
+DIMENSIONS: Tuple[str, str, str] = ("Ideational", "Interpretational", "Textual")
\`\`\``
  },
  {
    id: 'span_counts_violation',
    title: 'Deliberate Regression: Add span_counts to classify output',
    description: 'Test interface contract violation by injecting span_counts into classify response to see test 11 catch it.',
    targetFile: 'pipeline/matrix_pipeline.py',
    instruction: 'Accidentally add "span_counts": 1 to the return dictionary of classify() to test contract enforcement.',
    expectedTestStatus: 'fail_regression',
    sampleDiff: `\`\`\`diff
--- a/pipeline/matrix_pipeline.py
+++ b/pipeline/matrix_pipeline.py
@@ -83,3 +83,4 @@ def classify(record: Dict[str, Any], registry: Dict[str, Any], key: str) -> Dic
         "evidence_observation": observation,
         "provisional_interpretation": provisional_interp,
+        "span_counts": 1,
     }
\`\`\``
  }
];
