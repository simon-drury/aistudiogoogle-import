import React, { useState } from 'react';
import {
  FileCode,
  Copy,
  Check,
  RotateCcw,
  Save,
  CheckCircle2
} from 'lucide-react';
import { VirtualFile } from '../types/pipeline';

interface CodebaseViewerProps {
  files: Record<string, VirtualFile>;
  onUpdateFile: (path: string, content: string) => void;
  onResetFile: (path: string) => void;
}

export const CodebaseViewer: React.FC<CodebaseViewerProps> = ({
  files,
  onUpdateFile,
  onResetFile,
}) => {
  const filePaths = Object.keys(files);
  const [activePath, setActivePath] = useState<string>(filePaths[0] || 'pipeline/matrix_pipeline.py');
  const [copied, setCopied] = useState<boolean>(false);
  const [savedToast, setSavedToast] = useState<boolean>(false);

  const currentFile = files[activePath];

  const handleCopy = () => {
    if (currentFile) {
      navigator.clipboard.writeText(currentFile.content);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleChange = (newVal: string) => {
    onUpdateFile(activePath, newVal);
  };

  const handleSave = () => {
    setSavedToast(true);
    setTimeout(() => setSavedToast(false), 2000);
  };

  const isModified = currentFile && currentFile.content !== currentFile.initialContent;

  return (
    <div className="space-y-4">
      {/* File Navigation & Toolbar */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        {/* File Tabs */}
        <div className="flex space-x-1 overflow-x-auto">
          {filePaths.map((path) => {
            const file = files[path];
            const isSelected = activePath === path;
            const fileModified = file.content !== file.initialContent;

            return (
              <button
                key={path}
                onClick={() => setActivePath(path)}
                className={`flex items-center space-x-2 px-3 py-1.5 rounded-lg text-xs font-mono transition ${
                  isSelected
                    ? 'bg-indigo-600/30 text-indigo-300 border border-indigo-500/50'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
                }`}
              >
                <FileCode className="w-3.5 h-3.5" />
                <span>{file.name}</span>
                {fileModified && (
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-400" title="Modified" />
                )}
              </button>
            );
          })}
        </div>

        {/* Actions */}
        <div className="flex items-center space-x-2 shrink-0">
          {isModified && (
            <span className="text-[11px] font-mono text-amber-400 px-2 py-0.5 rounded bg-amber-950/60 border border-amber-800/80">
              modified by patch
            </span>
          )}

          <button
            onClick={() => onResetFile(activePath)}
            disabled={!isModified}
            title="Revert this file to original unedited state"
            className="flex items-center space-x-1 px-2.5 py-1 text-xs rounded bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-slate-300 border border-slate-700 transition"
          >
            <RotateCcw className="w-3 h-3" />
            <span>Revert File</span>
          </button>

          <button
            onClick={handleCopy}
            className="flex items-center space-x-1 px-2.5 py-1 text-xs rounded bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 transition"
          >
            {copied ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
            <span>{copied ? 'Copied' : 'Copy Code'}</span>
          </button>

          <button
            onClick={handleSave}
            className="flex items-center space-x-1 px-3 py-1 text-xs font-medium rounded bg-emerald-600 hover:bg-emerald-500 text-white transition shadow"
          >
            {savedToast ? <CheckCircle2 className="w-3 h-3" /> : <Save className="w-3 h-3" />}
            <span>{savedToast ? 'Saved' : 'Save'}</span>
          </button>
        </div>
      </div>

      {/* Code Editor Container */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden shadow-lg">
        <div className="bg-slate-950 px-4 py-2 border-b border-slate-800 flex items-center justify-between text-xs font-mono text-slate-400">
          <span>{activePath}</span>
          <span>{currentFile ? currentFile.content.split('\n').length : 0} lines</span>
        </div>

        <div className="relative">
          <textarea
            value={currentFile?.content || ''}
            onChange={(e) => handleChange(e.target.value)}
            rows={24}
            className="w-full bg-slate-950 text-slate-200 font-mono text-xs p-4 leading-relaxed focus:outline-none focus:ring-1 focus:ring-indigo-500/50 resize-y"
            spellCheck={false}
          />
        </div>
      </div>
    </div>
  );
};
