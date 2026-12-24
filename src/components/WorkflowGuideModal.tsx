import React, { useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  Copy,
  Check,
  Shield,
  Zap,
  Cpu,
  ArrowRight
} from 'lucide-react';
import { MANDATORY_OUTPUT_CONSTRAINT, HANDOVER_CONTEXT_TEMPLATE } from '../data/matrixDefaultCode';

interface WorkflowGuideProps {
  onGoToPlayground: () => void;
}

export const WorkflowGuide: React.FC<WorkflowGuideProps> = ({ onGoToPlayground }) => {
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
        '[Paste the exact next change you want to make here. Be explicit.]'
      ).replace(
        '{FILES_TO_REFERENCE}',
        '[paste only the files you need edited, or the relevant sections. Keep minimal.]'
      )
    );
    setCopiedHandover(true);
    setTimeout(() => setCopiedHandover(false), 2000);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8 py-2">
      {/* Hero */}
      <div className="text-center space-y-3">
        <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-indigo-950 border border-indigo-800 text-indigo-300 text-xs font-mono">
          <Zap className="w-3.5 h-3.5 text-indigo-400" />
          <span>Operational Architecture & Workflow</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
          Why Move to Gemini Playground
        </h1>
        <p className="text-sm text-slate-300 max-w-2xl mx-auto leading-relaxed">
          Colab chat defaults to dumping entire files in giant blocks. Gemini Playground with Gemini 2.5 Pro enables surgical diff edits and rigorous execution loops.
        </p>
      </div>

      {/* Comparison Table */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden shadow-lg">
        <div className="p-4 bg-slate-950/80 border-b border-slate-800 font-semibold text-xs uppercase tracking-wider text-slate-200">
          Playground vs Colab Chat Comparison
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-slate-800 text-slate-400 font-mono text-[11px]">
                <th className="p-3.5 pl-4">What We Need</th>
                <th className="p-3.5 text-indigo-300 bg-indigo-950/20">Gemini Playground (AI Studio)</th>
                <th className="p-3.5 text-amber-300 bg-amber-950/10">Colab Gemini Chat</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800 text-slate-300">
              <tr>
                <td className="p-3.5 pl-4 font-medium text-white">Tight, surgical edits</td>
                <td className="p-3.5 bg-indigo-950/10 text-emerald-300">
                  <strong>Much better.</strong> Easier to force strict output and git diffs.
                </td>
                <td className="p-3.5 text-rose-300/90">
                  <strong>Poor.</strong> Defaults to dumping entire files in one block.
                </td>
              </tr>
              <tr>
                <td className="p-3.5 pl-4 font-medium text-white">Copy/paste & review</td>
                <td className="p-3.5 bg-indigo-950/10 text-emerald-300">
                  <strong>Easy.</strong> Clean response pane, selectable text, no UI fighting.
                </td>
                <td className="p-3.5 text-rose-300/90">
                  <strong>Clunky.</strong> Hard to select cleanly, encourages one-big-answer behaviour.
                </td>
              </tr>
              <tr>
                <td className="p-3.5 pl-4 font-medium text-white">Iteration without "wrapping up"</td>
                <td className="p-3.5 bg-indigo-950/10 text-emerald-300">
                  <strong>Good.</strong> Doesn't assume turn is over unless you stop. You control thread.
                </td>
                <td className="p-3.5 text-amber-300/90">
                  <strong>Mediocre.</strong> Tends to try to prematurely complete or conclude.
                </td>
              </tr>
              <tr>
                <td className="p-3.5 pl-4 font-medium text-white">Execution (pytest)</td>
                <td className="p-3.5 bg-indigo-950/10 text-slate-400">
                  No. It's chat & prompt playground.
                </td>
                <td className="p-3.5 text-emerald-300">
                  <strong>Yes.</strong> Already in the notebook runtime.
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <div className="p-3 bg-slate-950/50 text-[11px] text-slate-400 font-mono text-center border-t border-slate-800">
          The optimal split: <strong className="text-indigo-300">Playground for thinking and diffs</strong> ⇄ <strong className="text-amber-300">Colab for running pytest code</strong>.
        </div>
      </div>

      {/* Model Selection */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-3">
        <div className="flex items-center space-x-2">
          <Cpu className="w-4 h-4 text-indigo-400" />
          <h3 className="text-sm font-semibold text-white">Which Model to Pick: Gemini 2.5 Pro</h3>
        </div>
        <p className="text-xs text-slate-300 leading-relaxed">
          Use <strong>Gemini 2.5 Pro</strong>. It is the most precise at following constraints (especially for unified git diffs), making surgical edits, and respecting tight guardrails. Flash models are faster but looser; for matrix pipeline architecture, rigour is essential.
        </p>
      </div>

      {/* Stopping Generic Output: Hard Constraint Block */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <Shield className="w-4 h-4 text-emerald-400" />
            <h3 className="text-sm font-semibold text-white">
              How to Stop Generic Output (The Hard Constraint)
            </h3>
          </div>
          <button
            onClick={handleCopyConstraint}
            className="flex items-center space-x-1.5 px-3 py-1.5 text-xs rounded bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition"
          >
            {copiedConstraint ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copiedConstraint ? 'Copied' : 'Copy Constraint'}</span>
          </button>
        </div>
        <p className="text-xs text-slate-400">
          Paste this hard constraint once at the top of your message in Playground. That kills the over-generating behaviour immediately:
        </p>
        <pre className="bg-slate-950 p-3.5 rounded-lg border border-slate-800 text-[11px] font-mono text-slate-300 whitespace-pre overflow-x-auto leading-relaxed">
          {MANDATORY_OUTPUT_CONSTRAINT}
        </pre>
      </div>

      {/* The 4-Step Tight Workflow */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4">
        <h3 className="text-sm font-semibold text-white">Recommended Workflow (To Keep It Tight)</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div className="p-3 rounded-lg bg-slate-950 border border-slate-800 space-y-1">
            <div className="font-semibold text-indigo-300 font-mono">1. Playground</div>
            <p className="text-slate-400">
              Paste the constraint + the code you need + the exact change. Get back only a unified diff.
            </p>
          </div>
          <div className="p-3 rounded-lg bg-slate-950 border border-slate-800 space-y-1">
            <div className="font-semibold text-indigo-300 font-mono">2. Review</div>
            <p className="text-slate-400">
              Quickly sanity-check the diff (what lines change, nothing else).
            </p>
          </div>
          <div className="p-3 rounded-lg bg-slate-950 border border-slate-800 space-y-1">
            <div className="font-semibold text-amber-300 font-mono">3. Colab</div>
            <p className="text-slate-400">
              Apply that diff (<code>!patch -p1 &lt; diff.patch</code> or paste hunks) and run <code>pytest -v</code>.
            </p>
          </div>
          <div className="p-3 rounded-lg bg-slate-950 border border-slate-800 space-y-1">
            <div className="font-semibold text-amber-300 font-mono">4. Playground Feedback</div>
            <p className="text-slate-400">
              Paste the full, unedited pytest output back in. Ask for a diff to fix only the failures. No summaries.
            </p>
          </div>
        </div>
      </div>

      {/* Handover Block */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold text-white">Handover to Start in Playground Now</h3>
          <button
            onClick={handleCopyHandover}
            className="flex items-center space-x-1.5 px-3 py-1.5 text-xs rounded bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition"
          >
            {copiedHandover ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copiedHandover ? 'Copied' : 'Copy Handover Block'}</span>
          </button>
        </div>
        <p className="text-xs text-slate-400">
          Paste this block into Playground as your first message (after the constraint above) to avoid re-explaining:
        </p>
        <pre className="bg-slate-950 p-3.5 rounded-lg border border-slate-800 text-[11px] font-mono text-slate-300 whitespace-pre overflow-x-auto max-h-56 leading-relaxed">
          {HANDOVER_CONTEXT_TEMPLATE}
        </pre>
      </div>

      {/* CTA */}
      <div className="text-center pt-2">
        <button
          onClick={onGoToPlayground}
          className="inline-flex items-center space-x-2 px-5 py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-medium text-xs shadow-md transition"
        >
          <span>Open Playground Prompt & Diff Studio</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
