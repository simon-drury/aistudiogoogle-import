# MATRIX PIPELINE: GOVERNOR ⇄ WORKER HANDOVER LEDGER

## System Role Configuration
- **Governor (Current)**: Microsoft M1 Thinking (Reasoning / Architecture / Task Definition)
- **Worker / Slave (Current)**: Google AI Studio (Execution / Shell / Python Runtime / Patch Application)
- **Future State**: Perplexity joins rotation; Governor and Worker roles become interchangeable per turn/cycle.

---

## Current Repository Baseline
- **Pipeline Implementation**: `pipeline/matrix_pipeline.py`
- **Test Suite**: `tests/test_matrix_pipeline.py`
- **Execution Harness**: `python3 tests/run_tests.py`
- **Status**: **11/11 TESTS PASSING** (0 failures, 0 regressions)

### Active Invariants (Non-Negotiable)
1. **Schema**: 3×3 matrix with dimensions `("Ideational", "Interpersonal", "Textual")`
   - *Renamed*: Legacy `Interpretational` is renamed to `Interpersonal`.
2. **Keys (9)**: Row 0 (Ideational): `ID_IP`, `ID_MD`, `ID_TN`; Row 1 (Interpersonal): `IP_IP`, `IP_MD`, `IP_TN`; Row 2 (Textual): `TX_IP`, `TX_MD`, `TX_TN`.
3. **Explicit Coordinate Mapping**: `KEY_TO_COORDS` defines explicit `(row, col)` tuples within `[0..2, 0..2]`:
   - Row 0 (Ideational): `ID_IP: (0, 0)`, `ID_MD: (0, 1)`, `ID_TN: (0, 2)`.
   - Row 1 (Interpersonal): `IP_IP: (1, 0)`, `IP_MD: (1, 1)`, `IP_TN: (1, 2)`.
   - Row 2 (Textual): `TX_IP: (2, 0)`, `TX_MD: (2, 1)`, `TX_TN: (2, 2)`.
4. **Deep-Copy Isolation**: `copy.deepcopy()` is enforced on `evidence_observation` and `provisional_interpretation` when assembling cells into the grid.
5. **Evidence Isolation**: Only `evidence_id`, `start_offset`, `end_offset`, `exact_text`, and the `corpus` string are read. Position and `has_whitespace_after` are strictly derived from offsets. Untrusted metadata/positions are never passed through.
6. **Abstention Contract**: `category="A"`, `assessment_status="assessed_abstain"`, `evidence_ids_used=[]`, `unresolved_dependencies=["marker_unresolved"]`.
7. **Interface Contract**: `classify(record, registry, key)` and `assemble(unit_id, elements, reference_vector_supplied)`. Zero `span_counts` in signatures or outputs.

---

## Operating Protocol for Governor ⇄ Worker

### When AI Studio acts as Worker (Current):
- **Input accepted**: Unified git diff patch or explicit surgical instruction from the Governor.
- **Action**: Apply patch, run `python3 tests/run_tests.py`.
- **Output returned**: Clean execution output (passed/failed tests, exact traceback if failed, or confirmation if passed). No conversational padding or unsolicited code.

### When AI Studio acts as Governor:
- **Input**: Current test state, failure trace, or user goal.
- **Action**: Formulate surgical unified diff patch adhering strictly to the MANDATORY OUTPUT FORMAT.
- **Output**: Pure unified diff patch block ready for the worker to execute and verify.

---

## Log of Operations
| Turn | Role | Action | Test Result | Ledger Entry |
|------|------|--------|-------------|--------------|
| T0 | Governor (M1) | Initial handover definition | 11/11 Passing | Renamed Interpretational -> Interpersonal; 9 keys; deep-copy & evidence isolation established. |
| T1 | Worker (AI Studio) | Re-alignment & runtime harness setup | 11/11 Passing | Created `pipeline/matrix_pipeline.py`, `tests/test_matrix_pipeline.py`, and `tests/run_tests.py`. Real Python 3.10 execution verified. |
| T2 | Worker (AI Studio) | Standalone Agent & App Architecture Scaffolding | 11/11 Passing | Extracted pure agent core (`packages/core`), CLI runner (`apps/cli`), local HTTP API server (`packages/server` & `/api/analyze`), and desktop scaffold (`apps/desktop`). Added in-app Standalone Agent Studio & CLI emulator. Zero-cloud offline mode operational. |
| T3 | Worker (AI Studio) | Strict Row 0 Ideational (ID) Alignment | 11/11 Passing | Aligned Row 0 strictly to Ideational (`ID_IP`, `ID_MD`, `ID_TN`), Row 1 to Interpersonal (`IP_IP`, `IP_MD`, `IP_TN`), and Row 2 to Textual (`TX_IP`, `TX_MD`, `TX_TN`). Corrected coordinate mappings and test assertions. |

