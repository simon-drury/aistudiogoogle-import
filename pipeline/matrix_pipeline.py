"""
pipeline/matrix_pipeline.py - 3x3 Matrix Assembly Pipeline

Dimensions: Ideational / Interpersonal / Textual
Keys (9): ID_IP, ID_MD, ID_TN, IP_IP, IP_MD, IP_TN, TX_IP, TX_MD, TX_TN
Rules:
- Unified assembly: METADATA_ELEMENT_KEYS covers all 9.
- KEY_TO_COORDS: explicit mapping to (row, col) in 3x3.
- Deep-copy isolation: copy.deepcopy() for evidence_observation and provisional_interpretation.
- Evidence isolation: derive position and has_whitespace_after only from start_offset, end_offset, exact_text, and corpus.
- Abstention: category="A", assessment_status="assessed_abstain", evidence_ids_used=[], unresolved_dependencies=["marker_unresolved"].
- Interfaces: classify(record, registry, key) and assemble(unit_id, elements, reference_vector_supplied). No span_counts.
"""

import copy
from typing import Dict, List, Tuple, Any, Optional

DIMENSIONS: Tuple[str, str, str] = ("Ideational", "Interpersonal", "Textual")

METADATA_ELEMENT_KEYS: List[str] = [
    "ID_IP", "ID_MD", "ID_TN",
    "IP_IP", "IP_MD", "IP_TN",
    "TX_IP", "TX_MD", "TX_TN"
]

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

ORIGINAL_SEVEN_ELEMENTS: List[str] = [
    "ID_IP", "IP_IP", "TX_IP", "ID_TN", "IP_TN", "TX_TN", "TX_MD"
]


def classify(record: Dict[str, Any], registry: Dict[str, Any], key: str) -> Dict[str, Any]:
    """
    Classifies a raw record into an element dictionary.
    Enforces evidence isolation.
    """
    if key not in METADATA_ELEMENT_KEYS:
        raise ValueError(f"Unknown element key: {key}")

    corpus = record.get("corpus", "")
    raw_evidence_list = record.get("raw_evidence", [])
    has_marker_dependency = record.get("has_marker_dependency", False)

    # Abstention rule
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

    derived_position = {"start": start, "end": end}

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
        "notes": f"Classified for {key}",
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
    Assembles elements into a 3x3 matrix.
    Enforces deep-copy isolation.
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

        # Deep-copy isolation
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

    vector_magnitude = 0.0
    if reference_vector_supplied:
        active = len(cells) - abstention_count
        vector_magnitude = round(active / 9.0, 4)

    return {
        "unit_id": unit_id,
        "cells": cells,
        "grid": grid,
        "reference_vector_supplied": reference_vector_supplied,
        "vector_magnitude": vector_magnitude,
        "total_abstentions": abstention_count,
    }
