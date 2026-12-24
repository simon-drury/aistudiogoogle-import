#!/usr/bin/env python3
"""
tests/run_tests.py - Executable test harness for Matrix Pipeline

Can be called directly:
  python3 tests/run_tests.py
"""

import sys
import os
import time
import inspect

sys.path.insert(0, os.getcwd())
import tests.test_matrix_pipeline as tm

def main():
    test_funcs = [
        (name, func)
        for name, func in inspect.getmembers(tm, inspect.isfunction)
        if name.startswith("test_")
    ]

    print("=" * 70)
    print(f"Matrix Pipeline Test Suite: {len(test_funcs)} items collected")
    print("=" * 70)

    passed = 0
    failed = 0
    failures = []

    t0 = time.time()
    for name, func in test_funcs:
        try:
            func()
            passed += 1
            print(f"PASSED {name}")
        except Exception as e:
            failed += 1
            failures.append((name, str(e)))
            print(f"FAILED {name}: {e}")

    duration = time.time() - t0
    print("=" * 70)
    if failed == 0:
        print(f"RESULT: ALL {passed} TESTS PASSED in {duration:.4f}s")
        sys.exit(0)
    else:
        print(f"RESULT: {failed} FAILED, {passed} PASSED in {duration:.4f}s")
        for f_name, f_err in failures:
            print(f"  - {f_name}: {f_err}")
        sys.exit(1)

if __name__ == "__main__":
    main()
