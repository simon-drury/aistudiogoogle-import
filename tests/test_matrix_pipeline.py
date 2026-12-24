"""
tests/test_matrix_pipeline.py - Complete 11-test suite for Matrix Pipeline
"""

import sys
import os
import copy

# Add repo root to path
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from pipeline.matrix_pipeline import (
    DIMENSIONS,
    METADATA_ELEMENT_KEYS,
    KEY_TO_COORDS,
    ORIGINAL_SEVEN_ELEMENTS,
    classify,
    assemble,
)


def get_mock_registry():
    return {
        "version": "2.4.0",
        "rules": {"strict_isolation": True, "abstain_on_marker": True},
        "abstain_markers": ["marker_unresolved", "dep_missing"],
    }


def get_sample_record():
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
                "untrusted_cached_position": "10:16",
                "untrusted_whitespace_flag": False,
                "span_counts": 42,
            }
        ],
    }


def get_abstain_record():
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
        ],
    }


def test_matrix_dimensions_3x3():
    """1. Dimensions are Ideational, Interpersonal, Textual."""
    assert len(DIMENSIONS) == 3
    assert "Ideational" in DIMENSIONS
    assert "Interpersonal" in DIMENSIONS
    assert "Textual" in DIMENSIONS


def test_renamed_interpersonal_dimension():
    """2. Interpretational renamed to Interpersonal."""
    assert "Interpersonal" in DIMENSIONS
    assert "Interpretational" not in DIMENSIONS


def test_nine_element_keys_presence():
    """3. All 9 element keys present."""
    expected = {"ID_IP", "ID_MD", "ID_TN", "IP_IP", "IP_MD", "IP_TN", "TX_IP", "TX_MD", "TX_TN"}
    assert set(METADATA_ELEMENT_KEYS) == expected
    assert len(METADATA_ELEMENT_KEYS) == 9


def test_key_to_coords_explicit_mapping():
    """4. Explicit mapping to 3x3 coords with Row 0=Ideational(ID), Row 1=Interpersonal(IP), Row 2=Textual(TX)."""
    assert len(KEY_TO_COORDS) == 9
    for key in METADATA_ELEMENT_KEYS:
        assert key in KEY_TO_COORDS
        r, c = KEY_TO_COORDS[key]
        assert 0 <= r < 3
        assert 0 <= c < 3
        if key.startswith("ID_"):
            assert r == 0, f"Expected {key} on row 0 (Ideational), got {r}"
        elif key.startswith("IP_"):
            assert r == 1, f"Expected {key} on row 1 (Interpersonal), got {r}"
        elif key.startswith("TX_"):
            assert r == 2, f"Expected {key} on row 2 (Textual), got {r}"


def test_classify_evidence_isolation():
    """5. Evidence isolation: only read offsets, exact_text, ignore untrusted fields."""
    rec = get_sample_record()
    res = classify(rec, get_mock_registry(), "IP_IP")
    assert res["assessment_status"] == "assessed_ok"
    obs = res["evidence_observation"]
    assert obs["start_offset"] == 10
    assert obs["end_offset"] == 16
    assert obs["exact_text"] == "sample"
    assert obs["derived_position"] == {"start": 10, "end": 16}
    assert "untrusted_cached_position" not in obs


def test_abstention_handling_marker_unresolved():
    """6. Abstention: category='A', status='assessed_abstain', unresolved=['marker_unresolved']."""
    rec = get_abstain_record()
    res = classify(rec, get_mock_registry(), "TX_MD")
    assert res["category"] == "A"
    assert res["assessment_status"] == "assessed_abstain"
    assert res["evidence_ids_used"] == []
    assert res["unresolved_dependencies"] == ["marker_unresolved"]
    assert res["evidence_observation"] is None
    assert res["provisional_interpretation"] is None


def test_deep_copy_isolation_in_assembly():
    """7. Deep-copy isolation: mutations to original elements do not leak into assembled cells."""
    elem = classify(get_sample_record(), get_mock_registry(), "IP_IP")
    assembled = assemble("unit_001", [elem])
    cell = assembled["cells"]["IP_IP"]

    elem["evidence_observation"]["exact_text"] = "MUTATED"
    elem["provisional_interpretation"]["confidence"] = 0.0001

    assert cell["evidence_observation"]["exact_text"] == "sample"
    assert cell["provisional_interpretation"]["confidence"] == 0.95


def test_assemble_preserves_seven_original_elements():
    """8. Backward compatibility with 7 baseline elements."""
    elements = [classify(get_sample_record(), get_mock_registry(), k) for k in ORIGINAL_SEVEN_ELEMENTS]
    assembled = assemble("unit_compat", elements)
    for k in ORIGINAL_SEVEN_ELEMENTS:
        assert k in assembled["cells"]
        assert assembled["cells"][k]["assessment_status"] == "assessed_ok"


def test_vector_calculation_reference_supplied():
    """9. Reference vector calculation flag and magnitude."""
    elements = [classify(get_sample_record(), get_mock_registry(), k) for k in METADATA_ELEMENT_KEYS]
    no_ref = assemble("unit_noref", elements, reference_vector_supplied=False)
    assert no_ref["reference_vector_supplied"] is False
    assert no_ref["vector_magnitude"] == 0.0

    with_ref = assemble("unit_ref", elements, reference_vector_supplied=True)
    assert with_ref["reference_vector_supplied"] is True
    assert with_ref["vector_magnitude"] == 1.0


def test_whitespace_after_derivation_from_corpus():
    """10. has_whitespace_after derived from corpus boundary."""
    rec_space = {
        "corpus": "hello world",
        "raw_evidence": [{"evidence_id": "ev_1", "start_offset": 0, "end_offset": 5, "exact_text": "hello"}]
    }
    rec_nospace = {
        "corpus": "helloworld",
        "raw_evidence": [{"evidence_id": "ev_2", "start_offset": 0, "end_offset": 5, "exact_text": "hello"}]
    }
    r1 = classify(rec_space, {}, "IP_IP")
    r2 = classify(rec_nospace, {}, "IP_IP")
    assert r1["evidence_observation"]["has_whitespace_after"] is True
    assert r2["evidence_observation"]["has_whitespace_after"] is False


def test_no_span_counts_interface_contract():
    """11. No span_counts in classify or assemble signatures or output."""
    res = classify(get_sample_record(), get_mock_registry(), "TX_TN")
    assert "span_counts" not in res
    assembled = assemble("unit_contract", [res])
    assert "span_counts" not in assembled
    assert "span_counts" not in assembled["cells"]["TX_TN"]
