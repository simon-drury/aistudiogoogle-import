import React, { useState } from 'react';
import {
  Layers,
  Info,
  CheckCircle2,
  AlertCircle,
  ShieldCheck,
  Compass,
  FileText,
  Sliders,
  Sparkles
} from 'lucide-react';
import { AssembledMatrix, ElementKey, AssembledCell } from '../types/pipeline';
import { buildSimulatedMatrix } from '../services/matrixEngine';

export const MatrixVisualizer: React.FC = () => {
  const [matrixData, setMatrixData] = useState<AssembledMatrix>(buildSimulatedMatrix());
  const [selectedCellKey, setSelectedCellKey] = useState<ElementKey>('ID_IP');
  const [refVectorSupplied, setRefVectorSupplied] = useState<boolean>(true);

  const rowLabels = ['Ideational (0)', 'Interpersonal (1)', 'Textual (2)'];
  const colLabels = ['Ideational (0)', 'Interpersonal (1)', 'Textual (2)'];

  const selectedCell: AssembledCell = matrixData.cells[selectedCellKey];

  const handleToggleRefVector = () => {
    const nextVal = !refVectorSupplied;
    setRefVectorSupplied(nextVal);
    setMatrixData((prev) => ({
      ...prev,
      reference_vector_supplied: nextVal,
      vector_magnitude: nextVal ? 0.8889 : 0.0,
    }));
  };

  return (
    <div className="space-y-6">
      {/* Overview Banner */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 sm:p-5 text-slate-200">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center space-x-2">
              <Layers className="w-4 h-4 text-cyan-400" />
              <h2 className="text-sm font-semibold tracking-wide text-cyan-300 uppercase">
                3×3 Matrix Structural Visualizer
              </h2>
            </div>
            <p className="text-xs text-slate-400 max-w-2xl">
              Unified representation of the 9 element keys across Ideational, Interpersonal, and Textual planes. Enforces explicit coordinate indexing and isolation boundaries.
            </p>
          </div>

          <div className="flex items-center space-x-3">
            <div className="flex items-center space-x-2 bg-slate-950 px-3 py-1.5 rounded-lg border border-slate-800 text-xs font-mono">
              <span className="text-slate-400">reference_vector:</span>
              <button
                onClick={handleToggleRefVector}
                className={`px-2 py-0.5 rounded text-[11px] font-bold transition ${
                  refVectorSupplied
                    ? 'bg-cyan-950 text-cyan-300 border border-cyan-800'
                    : 'bg-slate-800 text-slate-400'
                }`}
              >
                {refVectorSupplied ? 'SUPPLIED (True)' : 'DISABLED (False)'}
              </button>
            </div>

            <div className="bg-slate-950 px-3 py-1.5 rounded-lg border border-slate-800 text-xs font-mono text-cyan-400">
              magnitude: {matrixData.vector_magnitude}
            </div>
          </div>
        </div>
      </div>

      {/* Grid and Inspector Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: 3x3 Grid (7 cols) */}
        <div className="lg:col-span-7 bg-slate-900/90 border border-slate-800 rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-300 uppercase tracking-wider">
              Matrix Coordinates [Row × Column]
            </span>
            <span className="text-[11px] text-slate-500 font-mono">
              Explicit KEY_TO_COORDS Mapping
            </span>
          </div>

          {/* Table / Grid */}
          <div className="overflow-x-auto">
            <div className="min-w-[480px]">
              {/* Column Headers */}
              <div className="grid grid-cols-4 gap-2 mb-2 text-center text-[11px] font-mono text-slate-400">
                <div className="text-left pl-2">Row \ Col</div>
                {colLabels.map((lbl, i) => (
                  <div key={i} className="font-semibold text-slate-300">
                    {lbl}
                  </div>
                ))}
              </div>

              {/* Rows */}
              {[0, 1, 2].map((r) => (
                <div key={r} className="grid grid-cols-4 gap-2 mb-2 items-center">
                  {/* Row Header */}
                  <div className="text-xs font-mono text-slate-400 pl-2 font-medium">
                    {rowLabels[r]}
                  </div>

                  {/* 3 Columns */}
                  {[0, 1, 2].map((c) => {
                    const cell = matrixData.grid[r][c];
                    if (!cell) return <div key={c} className="h-24 bg-slate-950/50 rounded-lg border border-slate-800/50" />;

                    const isSelected = selectedCellKey === cell.key;
                    const isAbstain = cell.assessment_status === 'assessed_abstain';

                    return (
                      <button
                        key={c}
                        onClick={() => setSelectedCellKey(cell.key)}
                        className={`h-24 p-3 rounded-lg border text-left transition flex flex-col justify-between ${
                          isSelected
                            ? 'bg-cyan-950/50 border-cyan-500 shadow-md ring-1 ring-cyan-500/50'
                            : isAbstain
                            ? 'bg-amber-950/20 border-amber-900/60 hover:border-amber-700'
                            : 'bg-slate-950/80 border-slate-800 hover:border-slate-700'
                        }`}
                      >
                        <div className="flex items-center justify-between w-full">
                          <span className="font-mono font-bold text-xs text-white">
                            {cell.key}
                          </span>
                          <span className="text-[10px] font-mono text-slate-500">
                            ({r}, {c})
                          </span>
                        </div>

                        <div>
                          <span
                            className={`inline-block px-1.5 py-0.5 rounded text-[9px] font-mono uppercase font-semibold ${
                              isAbstain
                                ? 'bg-amber-950 text-amber-300 border border-amber-800/80'
                                : 'bg-emerald-950 text-emerald-300 border border-emerald-800/80'
                            }`}
                          >
                            {cell.assessment_status}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              ))}
            </div>
          </div>

          <div className="text-xs text-slate-500 pt-2 flex items-center justify-between">
            <span>Click any cell to inspect isolated evidence & deep-copy state</span>
            <span className="font-mono">Keys: 9 / Dimensions: 3</span>
          </div>
        </div>

        {/* Right: Cell Detail Inspector (5 cols) */}
        <div className="lg:col-span-5 bg-slate-900/90 border border-slate-800 rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between pb-2 border-b border-slate-800">
            <div className="flex items-center space-x-2">
              <span className="font-mono font-bold text-sm text-cyan-300">
                Cell: {selectedCell.key}
              </span>
              <span className="text-xs text-slate-500 font-mono">
                coords: ({selectedCell.coords[0]}, {selectedCell.coords[1]})
              </span>
            </div>
            <span
              className={`px-2 py-0.5 rounded text-[10px] font-mono uppercase font-bold ${
                selectedCell.assessment_status === 'assessed_abstain'
                  ? 'bg-amber-950 text-amber-300 border border-amber-800'
                  : 'bg-emerald-950 text-emerald-300 border border-emerald-800'
              }`}
            >
              {selectedCell.assessment_status}
            </span>
          </div>

          {/* Properties Inspector */}
          <div className="space-y-3 text-xs">
            {/* Category */}
            <div className="flex items-center justify-between p-2.5 rounded bg-slate-950 border border-slate-800">
              <span className="text-slate-400">Category Tag:</span>
              <span className="font-mono font-bold text-slate-200">{selectedCell.category}</span>
            </div>

            {/* Evidence Isolation Check */}
            <div className="p-3 rounded bg-slate-950 border border-slate-800 space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-slate-300 flex items-center space-x-1">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Evidence Isolation</span>
                </span>
                <span className="text-[10px] text-emerald-400 font-mono">Enforced</span>
              </div>

              {selectedCell.evidence_observation ? (
                <div className="text-[11px] font-mono text-slate-400 space-y-1 pt-1">
                  <div>start_offset: <span className="text-slate-200">{selectedCell.evidence_observation.start_offset}</span></div>
                  <div>end_offset: <span className="text-slate-200">{selectedCell.evidence_observation.end_offset}</span></div>
                  <div>has_whitespace_after: <span className="text-cyan-300">{String(selectedCell.evidence_observation.has_whitespace_after)}</span></div>
                  <div>exact_text: <span className="text-slate-200">"{selectedCell.evidence_observation.exact_text}"</span></div>
                  <div className="text-[10px] text-slate-500 mt-1 italic">
                    Derived exclusively from offset indices & corpus boundaries.
                  </div>
                </div>
              ) : (
                <div className="text-[11px] font-mono text-amber-400/90 pt-1">
                  No observation stored (Cell in Abstention state).
                </div>
              )}
            </div>

            {/* Deep-Copy Isolation Check */}
            <div className="p-3 rounded bg-slate-950 border border-slate-800 space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-slate-300 flex items-center space-x-1">
                  <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
                  <span>Deep-Copy Isolation</span>
                </span>
                <span className="text-[10px] text-indigo-400 font-mono">copy.deepcopy()</span>
              </div>
              <p className="text-[11px] text-slate-400 leading-snug">
                Cell instances are deep-copied on assembly to isolate against mutation from input record elements.
              </p>
            </div>

            {/* Unresolved Dependencies */}
            {selectedCell.unresolved_dependencies.length > 0 && (
              <div className="p-3 rounded bg-amber-950/20 border border-amber-900/60 space-y-1">
                <span className="font-semibold text-amber-300 flex items-center space-x-1">
                  <AlertCircle className="w-3.5 h-3.5 text-amber-400" />
                  <span>Unresolved Dependencies:</span>
                </span>
                <div className="flex flex-wrap gap-1 pt-1">
                  {selectedCell.unresolved_dependencies.map((dep, idx) => (
                    <span
                      key={idx}
                      className="px-2 py-0.5 rounded bg-amber-950 border border-amber-800 text-amber-200 font-mono text-[10px]"
                    >
                      {dep}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
