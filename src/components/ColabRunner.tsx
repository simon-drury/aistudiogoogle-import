import React, { useState } from 'react';
import {
  Terminal,
  Play,
  CheckCircle2,
  XCircle,
  Copy,
  Check,
  RotateCcw,
  AlertCircle,
  ExternalLink,
  ChevronDown,
  ChevronRight,
  Bug
} from 'lucide-react';
import { TestSuiteRun, PytestResult } from '../types/pipeline';

interface ColabRunnerProps {
  suiteRun: TestSuiteRun;
  onRunTests: () => void;
  onRevertCode: () => void;
  onInjectRegression: () => void;
  onNavigateToPlayground: () => void;
}

export const ColabRunner: React.FC<ColabRunnerProps> = ({
  suiteRun,
  onRunTests,
  onRevertCode,
  onInjectRegression,
  onNavigateToPlayground,
}) => {
  const [viewMode, setViewMode] = useState<'visual' | 'terminal'>('visual');
  const [copiedConsole, setCopiedConsole] = useState(false);
  const [selectedFailure, setSelectedFailure] = useState<string | null>(null);

  const handleCopyPytestOutput = () => {
    const textToCopy = `FAILED PYTEST OUTPUT TO FIX:\n\n${suiteRun.rawPytestOutput}\n\nPlease generate a unified git diff patch to fix only these test failures. Adhere strictly to the OUTPUT FORMAT constraints.`;
    navigator.clipboard.writeText(textToCopy);
    setCopiedConsole(true);
    setTimeout(() => setCopiedConsole(false), 2000);
  };

  const allPassed = suiteRun.failed === 0;

  return (
    <div className="space-y-6">
      {/* Colab Notebook Header Box */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 sm:p-5 text-slate-200">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center space-x-2">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-400" />
              <h2 className="text-sm font-semibold tracking-wide text-amber-300 uppercase">
                Colab Test Runner Environment
              </h2>
            </div>
            <p className="text-xs text-slate-400">
              Role: Execution harness. Run <code>pytest -v</code>, verify matrix invariants, and feed raw failures back to Playground.
            </p>
          </div>

          <div className="flex items-center space-x-2">
            <button
              onClick={onRunTests}
              className="flex items-center space-x-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white shadow transition"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>Run pytest -v</span>
            </button>

            <button
              onClick={onRevertCode}
              title="Reset matrix pipeline to clean passing state"
              className="flex items-center space-x-1 px-3 py-2 text-xs font-medium rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 transition"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Reset Code</span>
            </button>

            <button
              onClick={onInjectRegression}
              title="Deliberately inject a regression to observe test failure detection"
              className="flex items-center space-x-1 px-3 py-2 text-xs font-medium rounded-lg bg-rose-950/60 hover:bg-rose-900/60 text-rose-300 border border-rose-800/80 transition"
            >
              <Bug className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Inject Test Bug</span>
            </button>
          </div>
        </div>
      </div>

      {/* Notebook Cell */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-xl overflow-hidden shadow-lg">
        {/* Cell Command Bar */}
        <div className="bg-slate-950 px-4 py-3 border-b border-slate-800 flex items-center justify-between text-xs font-mono">
          <div className="flex items-center space-x-3">
            <span className="text-slate-500 font-bold">[ 1 ]</span>
            <span className="text-slate-200">!pytest -v tests/test_matrix_pipeline.py</span>
          </div>

          <div className="flex items-center space-x-2">
            <div className="flex rounded-md bg-slate-900 p-0.5 border border-slate-800 text-[11px]">
              <button
                onClick={() => setViewMode('visual')}
                className={`px-2.5 py-1 rounded transition ${
                  viewMode === 'visual'
                    ? 'bg-slate-800 text-white font-medium'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Test Items ({suiteRun.passed}/{suiteRun.total})
              </button>
              <button
                onClick={() => setViewMode('terminal')}
                className={`px-2.5 py-1 rounded transition ${
                  viewMode === 'terminal'
                    ? 'bg-slate-800 text-white font-medium'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Raw Terminal Output
              </button>
            </div>

            <button
              onClick={handleCopyPytestOutput}
              title="Copy pytest output formatted for Playground prompt feedback"
              className="flex items-center space-x-1 px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 text-xs"
            >
              {copiedConsole ? (
                <>
                  <Check className="w-3 h-3 text-emerald-400" />
                  <span className="text-emerald-400">Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-3 h-3 text-slate-400" />
                  <span>Copy for Playground</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Content View: Visual vs Raw Terminal */}
        {viewMode === 'visual' ? (
          <div className="p-4 sm:p-5 space-y-4">
            {/* Status summary banner */}
            <div
              className={`p-3.5 rounded-lg border flex items-center justify-between text-xs font-mono ${
                allPassed
                  ? 'bg-emerald-950/30 border-emerald-800/80 text-emerald-300'
                  : 'bg-rose-950/40 border-rose-800/80 text-rose-300'
              }`}
            >
              <div className="flex items-center space-x-2">
                {allPassed ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                ) : (
                  <XCircle className="w-4 h-4 text-rose-400" />
                )}
                <span className="font-semibold">
                  {allPassed
                    ? `SUCCESS: All 11 tests passed in ${suiteRun.durationMs}ms`
                    : `FAILURE: ${suiteRun.failed} test(s) failed in ${suiteRun.durationMs}ms`}
                </span>
              </div>

              {!allPassed && (
                <button
                  onClick={onNavigateToPlayground}
                  className="px-2.5 py-1 rounded bg-rose-600 hover:bg-rose-500 text-white font-sans text-xs transition"
                >
                  Generate Fix in Playground →
                </button>
              )}
            </div>

            {/* Test Items List */}
            <div className="space-y-2">
              {suiteRun.results.map((test, index) => {
                const isPassed = test.status === 'passed';
                const isExpanded = selectedFailure === test.name;

                return (
                  <div
                    key={index}
                    className={`border rounded-lg text-xs transition ${
                      isPassed
                        ? 'bg-slate-950/40 border-slate-800/80 hover:border-slate-700'
                        : 'bg-rose-950/20 border-rose-900/60'
                    }`}
                  >
                    <div
                      onClick={() => !isPassed && setSelectedFailure(isExpanded ? null : test.name)}
                      className={`p-3 flex items-center justify-between cursor-pointer ${
                        !isPassed ? 'hover:bg-rose-950/30' : ''
                      }`}
                    >
                      <div className="flex items-center space-x-3">
                        {isPassed ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                        ) : (
                          <XCircle className="w-4 h-4 text-rose-400 shrink-0" />
                        )}
                        <div>
                          <div className="font-mono font-medium text-slate-200">
                            {test.name.replace('tests/test_matrix_pipeline.py::', '')}
                          </div>
                          <div className="text-[11px] text-slate-400 mt-0.5">
                            {test.description}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center space-x-3">
                        <span className="text-[11px] font-mono text-slate-500">
                          {test.durationMs}ms
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-mono uppercase font-bold ${
                            isPassed
                              ? 'bg-emerald-950 text-emerald-300 border border-emerald-800'
                              : 'bg-rose-950 text-rose-300 border border-rose-800'
                          }`}
                        >
                          {test.status}
                        </span>
                      </div>
                    </div>

                    {/* Failure details breakdown */}
                    {!isPassed && test.failureMessage && (
                      <div className="px-3 pb-3 pt-1 border-t border-rose-900/40 bg-rose-950/40 text-[11px] font-mono text-rose-200 whitespace-pre-wrap">
                        <div className="font-bold text-rose-300 mb-1">Traceback / Assertion Error:</div>
                        {test.failureMessage}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          /* Raw Terminal View */
          <div className="bg-black p-4 font-mono text-xs text-slate-300 leading-relaxed overflow-x-auto min-h-[360px]">
            <pre className="whitespace-pre">{suiteRun.rawPytestOutput}</pre>
          </div>
        )}
      </div>
    </div>
  );
};
