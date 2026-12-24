import React, { useState } from 'react';
import {
  Terminal,
  Cpu,
  Layers,
  Copy,
  Check,
  Play,
  RotateCcw,
  BookOpen,
  Sparkles,
  ShieldCheck,
  ExternalLink,
  Code2,
  Compass
} from 'lucide-react';
import { MANDATORY_OUTPUT_CONSTRAINT, HANDOVER_CONTEXT_TEMPLATE } from '../data/matrixDefaultCode';

interface HeaderProps {
  activeTab: 'standalone' | 'playground' | 'colab' | 'codebase' | 'matrix' | 'guide';
  setActiveTab: (tab: 'standalone' | 'playground' | 'colab' | 'codebase' | 'matrix' | 'guide') => void;
  passedTestsCount: number;
  totalTestsCount: number;
  onRunPytest: () => void;
  onResetCodebase: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  activeTab,
  setActiveTab,
  passedTestsCount,
  totalTestsCount,
  onRunPytest,
  onResetCodebase,
}) => {
  const [copiedConstraint, setCopiedConstraint] = useState(false);
  const [copiedHandover, setCopiedHandover] = useState(false);

  const handleCopyConstraint = () => {
    navigator.clipboard.writeText(MANDATORY_OUTPUT_CONSTRAINT);
    setCopiedConstraint(true);
    setTimeout(() => setCopiedConstraint(false), 2000);
  };

  const handleCopyHandover = () => {
    navigator.clipboard.writeText(
      HANDOVER_CONTEXT_TEMPLATE.replace(
        '{CURRENT_TASK}',
        'Add coordinate bounds assertion in assemble() inside pipeline/matrix_pipeline.py'
      ).replace(
        '{FILES_TO_REFERENCE}',
        'pipeline/matrix_pipeline.py'
      )
    );
    setCopiedHandover(true);
    setTimeout(() => setCopiedHandover(false), 2000);
  };

  const allPassed = passedTestsCount === totalTestsCount;

  return (
    <header className="bg-slate-900 border-b border-slate-800 text-slate-100 sticky top-0 z-40 backdrop-blur">
      {/* Top Bar */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <div className="w-9 h-9 rounded-lg bg-indigo-600 flex items-center justify-center font-mono font-bold text-white shadow-md shadow-indigo-500/20">
            3×3
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <span className="font-semibold text-white tracking-tight">Matrix Studio</span>
              <span className="text-xs px-2 py-0.5 rounded-full bg-indigo-950 text-indigo-300 border border-indigo-800/80 font-mono">
                Gemini 2.5 Pro
              </span>
            </div>
            <p className="text-xs text-slate-400 hidden sm:block">
              Gemini Playground Diff Workbench ⇄ Colab Test Loop
            </p>
          </div>
        </div>

        {/* Global Action Buttons */}
        <div className="flex items-center space-x-2">
          {/* Quick Copy Constraint */}
          <button
            onClick={handleCopyConstraint}
            title="Copy strict git diff constraint to paste in Gemini Playground"
            className="flex items-center space-x-1.5 px-3 py-1.5 text-xs font-medium rounded-md bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition"
          >
            {copiedConstraint ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-400" />
                <span className="text-emerald-400">Copied Rule</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5 text-slate-400" />
                <span>Copy Diff Constraint</span>
              </>
            )}
          </button>

          {/* Quick Copy Handover */}
          <button
            onClick={handleCopyHandover}
            title="Copy 3x3 Matrix Handover Context block"
            className="hidden md:flex items-center space-x-1.5 px-3 py-1.5 text-xs font-medium rounded-md bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition"
          >
            {copiedHandover ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-400" />
                <span className="text-emerald-400">Copied Context</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5 text-slate-400" />
                <span>Copy Handover</span>
              </>
            )}
          </button>

          {/* Pytest status badge / trigger */}
          <button
            onClick={onRunPytest}
            className={`flex items-center space-x-2 px-3 py-1.5 rounded-md text-xs font-mono font-medium transition border ${
              allPassed
                ? 'bg-emerald-950/70 border-emerald-700/80 text-emerald-300 hover:bg-emerald-900/60'
                : 'bg-rose-950/70 border-rose-700/80 text-rose-300 hover:bg-rose-900/60'
            }`}
          >
            <Play className="w-3 h-3 fill-current" />
            <span>pytest: {passedTestsCount}/{totalTestsCount} passed</span>
          </button>

          {/* Reset Codebase */}
          <button
            onClick={onResetCodebase}
            title="Reset code files to original state"
            className="p-1.5 rounded-md text-slate-400 hover:text-slate-200 hover:bg-slate-800 transition"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Navigation Tabs & Flow Bar */}
      <div className="bg-slate-950 border-t border-slate-800/80 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto flex items-center justify-between overflow-x-auto">
          <nav className="flex space-x-1 py-1.5">
            <button
              onClick={() => setActiveTab('standalone')}
              className={`flex items-center space-x-2 px-3 py-1.5 rounded text-xs font-medium transition ${
                activeTab === 'standalone'
                  ? 'bg-cyan-600/30 text-cyan-200 border border-cyan-500/50 shadow-sm'
                  : 'text-cyan-300/80 hover:text-cyan-200 hover:bg-slate-900 border border-transparent'
              }`}
            >
              <Compass className="w-3.5 h-3.5 text-cyan-400" />
              <span className="font-semibold">Standalone Agent</span>
              <span className="text-[10px] px-1.5 py-0.2 rounded bg-cyan-950 text-cyan-300 border border-cyan-800">
                Core
              </span>
            </button>

            <button
              onClick={() => setActiveTab('playground')}
              className={`flex items-center space-x-2 px-3 py-1.5 rounded text-xs font-medium transition ${
                activeTab === 'playground'
                  ? 'bg-indigo-600/20 text-indigo-300 border border-indigo-500/40'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
              <span>1. Playground (Prompt & Diff)</span>
            </button>

            <button
              onClick={() => setActiveTab('colab')}
              className={`flex items-center space-x-2 px-3 py-1.5 rounded text-xs font-medium transition ${
                activeTab === 'colab'
                  ? 'bg-indigo-600/20 text-indigo-300 border border-indigo-500/40'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
              }`}
            >
              <Terminal className="w-3.5 h-3.5 text-amber-400" />
              <span>2. Colab (pytest -v Runner)</span>
            </button>

            <button
              onClick={() => setActiveTab('matrix')}
              className={`flex items-center space-x-2 px-3 py-1.5 rounded text-xs font-medium transition ${
                activeTab === 'matrix'
                  ? 'bg-indigo-600/20 text-indigo-300 border border-indigo-500/40'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
              }`}
            >
              <Layers className="w-3.5 h-3.5 text-cyan-400" />
              <span>3. 3×3 Matrix Visualizer</span>
            </button>

            <button
              onClick={() => setActiveTab('codebase')}
              className={`flex items-center space-x-2 px-3 py-1.5 rounded text-xs font-medium transition ${
                activeTab === 'codebase'
                  ? 'bg-indigo-600/20 text-indigo-300 border border-indigo-500/40'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
              }`}
            >
              <Code2 className="w-3.5 h-3.5 text-slate-400" />
              <span>Pipeline Codebase</span>
            </button>

            <button
              onClick={() => setActiveTab('guide')}
              className={`flex items-center space-x-2 px-3 py-1.5 rounded text-xs font-medium transition ${
                activeTab === 'guide'
                  ? 'bg-indigo-600/20 text-indigo-300 border border-indigo-500/40'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
              }`}
            >
              <BookOpen className="w-3.5 h-3.5 text-emerald-400" />
              <span>Workflow Guide</span>
            </button>
          </nav>

          <div className="hidden lg:flex items-center text-xs text-slate-500 font-mono space-x-2 py-1">
            <span>Isolation: Deep-Copy & Offsets</span>
            <span>•</span>
            <span>Strict Patch Only</span>
          </div>
        </div>
      </div>
    </header>
  );
};
