import React, { useState, useEffect } from 'react';
import {
  Terminal,
  Cpu,
  Layers,
  Play,
  RotateCcw,
  Check,
  Copy,
  Server,
  Monitor,
  Laptop,
  Radio,
  FileText,
  Activity,
  ShieldCheck,
  Compass,
  ArrowRight,
  ExternalLink,
  Code,
  HelpCircle,
  CheckCircle2,
  Zap,
  BookOpen
} from 'lucide-react';
import { SFLAnalysisResult, AppraisalSpan } from '../../packages/core/src/types';

const SAMPLE_CRITIQUES = [
  {
    title: 'Album Critique: Progressive Rock Masterpiece',
    artist: 'Radiohead',
    work: 'Kid A',
    text: `Kid A is undeniably a brilliant, breathtaking masterpiece. Thom Yorke's vocals evoke a haunting, moving vulnerability, while the production remains immaculate and flawless. However, the compositional pacing feels somewhat monotonous on the third track, perhaps testing listener patience. Nonetheless, Colin Greenwood's basslines demonstrate masterful, virtuoso musicianship throughout.`,
  },
  {
    title: 'Art Exhibition: Francis Bacon Retrospective',
    artist: 'Francis Bacon',
    work: 'Man in Blue',
    text: `The retrospective is an astonishing, intensely visceral experience. Bacon's brushwork displays extraordinary capacity and courage, confronting existential dread with raw veracity. While certain critics claim the later canvasses become slightly derivative, the emotional affect is overwhelmingly triumphant. It is truly an essential exhibition for modern art enthusiasts.`,
  },
  {
    title: 'Skeptical Review: Over-hyped Electronic Debut',
    artist: 'Synthetica',
    work: 'Neon Mirage',
    text: `Despite intense promotional fanfare, the debut album is disappointingly superficial and dull. The synthesizer arrangements sound sloppy and repetitive, lacking innovative harmonic structure. Although the lead single is undeniably catchy, the thematic substance feels clumsy and derivative. Arguably, the artist has yet to develop true technical maturity.`,
  },
];

export const StandaloneAgentStudio: React.FC<{
  onNavigateToMatrix?: () => void;
}> = ({ onNavigateToMatrix }) => {
  // Provider settings
  const [provider, setProvider] = useState<'offline' | 'ollama' | 'gemini' | 'openai'>('offline');
  const [model, setModel] = useState<string>('sfl-heuristic-v1');
  const [ollamaEndpoint, setOllamaEndpoint] = useState<string>('http://localhost:11434');

  // Input critique
  const [artist, setArtist] = useState<string>('Radiohead');
  const [workTitle, setWorkTitle] = useState<string>('Kid A');
  const [reviewText, setReviewText] = useState<string>(SAMPLE_CRITIQUES[0].text);

  // Status & Execution
  const [isAnalyzing, setIsAnalyzing] = useState<boolean>(false);
  const [analysisResult, setAnalysisResult] = useState<SFLAnalysisResult | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [copiedCurl, setCopiedCurl] = useState<boolean>(false);
  const [copiedCli, setCopiedCli] = useState<boolean>(false);

  // Active sub-tab
  const [activeSubTab, setActiveSubTab] = useState<'analysis' | 'cli' | 'architecture' | 'api' | 'quickstart'>('analysis');

  // CLI Emulator state
  const [cliInput, setCliInput] = useState<string>('status');
  const [cliOutput, setCliOutput] = useState<string>(
    `Appraisal Whisperer CLI v1.0.0 Ready.\nType a command or click one of the quick actions below.`
  );
  const [isCliRunning, setIsCliRunning] = useState<boolean>(false);

  // Server health / Ollama status
  const [serverStatus, setServerStatus] = useState<any>(null);

  // Fetch agent status on mount
  useEffect(() => {
    checkServerStatus();
  }, []);

  const checkServerStatus = async () => {
    try {
      const res = await fetch('/api/agent/status');
      if (res.ok) {
        const data = await res.json();
        setServerStatus(data);
      }
    } catch {
      // Server might still be booting or offline
    }
  };

  const handleSelectSample = (sample: typeof SAMPLE_CRITIQUES[0]) => {
    setArtist(sample.artist);
    setWorkTitle(sample.work);
    setReviewText(sample.text);
  };

  const handleRunAnalysis = async () => {
    if (!reviewText.trim()) return;
    setIsAnalyzing(true);
    setErrorMessage(null);

    try {
      const res = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          reviewText,
          artist,
          workTitle,
          provider,
          model: provider === 'ollama' && model === 'sfl-heuristic-v1' ? 'llama3' : model,
          ollamaEndpoint,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to analyze');
      }
      setAnalysisResult(data);
    } catch (err: any) {
      setErrorMessage(err.message || 'Error executing standalone SFL agent');
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleRunCliCommand = async (cmdToRun?: string) => {
    const cmd = cmdToRun || cliInput;
    if (!cmd.trim()) return;
    setIsCliRunning(true);

    try {
      const res = await fetch('/api/run-cli-command', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ command: cmd }),
      });
      const data = await res.json();
      const output = data.output || data.stderr || 'Command executed with no output.';
      setCliOutput(`$ appraisal-whisperer ${cmd}\n\n${output}`);
    } catch (err: any) {
      setCliOutput(`$ appraisal-whisperer ${cmd}\n\nError: ${err.message}`);
    } finally {
      setIsCliRunning(false);
    }
  };

  const curlSnippet = `curl -X POST http://localhost:3000/api/analyze \\
  -H "Content-Type: application/json" \\
  -d '{
    "artist": "${artist}",
    "workTitle": "${workTitle}",
    "provider": "${provider}",
    "model": "${model}",
    "reviewText": "${reviewText.replace(/\n/g, ' ').substring(0, 100)}..."
  }'`;

  const cliSnippet = `npx tsx apps/cli/src/index.ts analyze --text "${reviewText.replace(/"/g, '\\"').substring(0, 80)}..." --provider ${provider}`;

  return (
    <div className="space-y-6">
      {/* Banner / Header */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-5 shadow-lg backdrop-blur">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="flex items-center space-x-2.5">
              <span className="px-2.5 py-1 text-xs font-mono font-semibold rounded bg-cyan-950 text-cyan-300 border border-cyan-800/80">
                STANDALONE CORE
              </span>
              <span className="px-2 py-0.5 text-xs font-mono rounded bg-emerald-950 text-emerald-300 border border-emerald-800/70">
                Zero Cloud Capable
              </span>
              <span className="px-2 py-0.5 text-xs font-mono rounded bg-indigo-950 text-indigo-300 border border-indigo-800/70">
                TypeScript + Python Unified
              </span>
            </div>
            <h2 className="text-xl font-bold text-white mt-2">
              Appraisal Whisperer: Standalone Agent & Architecture
            </h2>
            <p className="text-xs text-slate-400 mt-1 max-w-3xl">
              Extracted from client-side dependencies into a pure, reusable Systemic Functional Linguistics (SFL)
              agent core (<code className="text-cyan-300 font-mono">packages/core</code>), callable via standalone CLI (<code className="text-cyan-300 font-mono">apps/cli</code>), local HTTP API (<code className="text-cyan-300 font-mono">packages/server</code>), or desktop binary (<code className="text-cyan-300 font-mono">apps/desktop</code>).
            </p>
          </div>

          {/* Sub-tab Navigation */}
          <div className="flex items-center bg-slate-950 p-1 rounded-lg border border-slate-800 shrink-0">
            <button
              onClick={() => setActiveSubTab('analysis')}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition flex items-center space-x-1.5 ${
                activeSubTab === 'analysis'
                  ? 'bg-indigo-600 text-white shadow'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Compass className="w-3.5 h-3.5" />
              <span>Agent Studio</span>
            </button>
            <button
              onClick={() => setActiveSubTab('cli')}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition flex items-center space-x-1.5 ${
                activeSubTab === 'cli'
                  ? 'bg-indigo-600 text-white shadow'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Terminal className="w-3.5 h-3.5" />
              <span>CLI Emulator</span>
            </button>
            <button
              onClick={() => setActiveSubTab('architecture')}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition flex items-center space-x-1.5 ${
                activeSubTab === 'architecture'
                  ? 'bg-indigo-600 text-white shadow'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>Architecture Map</span>
            </button>
            <button
              onClick={() => setActiveSubTab('api')}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition flex items-center space-x-1.5 ${
                activeSubTab === 'api'
                  ? 'bg-indigo-600 text-white shadow'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Server className="w-3.5 h-3.5" />
              <span>HTTP API & Desktop</span>
            </button>
            <button
              onClick={() => setActiveSubTab('quickstart')}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition flex items-center space-x-1.5 ${
                activeSubTab === 'quickstart'
                  ? 'bg-emerald-600 text-white shadow'
                  : 'text-emerald-400 hover:text-emerald-300'
              }`}
            >
              <HelpCircle className="w-3.5 h-3.5" />
              <span>User Guide & FAQ</span>
            </button>
          </div>
        </div>
      </div>

      {/* Main Studio View */}
      {activeSubTab === 'analysis' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left Configuration & Input Column */}
          <div className="lg:col-span-5 space-y-5">
            {/* Model Provider Config */}
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 shadow">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center space-x-1.5">
                  <Cpu className="w-3.5 h-3.5 text-cyan-400" />
                  <span>Agent Provider & Runtime</span>
                </span>
                <span className="text-[10px] font-mono text-slate-400">
                  {provider === 'offline'
                    ? '100% Offline (0 Keys)'
                    : provider === 'ollama'
                    ? 'Localhost Daemon'
                    : 'Server-Side Cloud'}
                </span>
              </div>

              {/* Provider Buttons */}
              <div className="grid grid-cols-2 gap-2 mb-3">
                <button
                  type="button"
                  onClick={() => {
                    setProvider('offline');
                    setModel('sfl-heuristic-v1');
                  }}
                  className={`p-2.5 rounded-lg border text-left transition flex flex-col justify-between ${
                    provider === 'offline'
                      ? 'bg-emerald-950/60 border-emerald-500/80 text-emerald-200'
                      : 'bg-slate-950 border-slate-800 text-slate-400 hover:bg-slate-800/50'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold">Offline SFL Engine</span>
                    <span className="w-2 h-2 rounded-full bg-emerald-400"></span>
                  </div>
                  <span className="text-[10px] text-slate-400 mt-1">
                    Deterministic lexicon & syntactic parser (instant)
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setProvider('ollama');
                    setModel('llama3');
                  }}
                  className={`p-2.5 rounded-lg border text-left transition flex flex-col justify-between ${
                    provider === 'ollama'
                      ? 'bg-indigo-950/60 border-indigo-500/80 text-indigo-200'
                      : 'bg-slate-950 border-slate-800 text-slate-400 hover:bg-slate-800/50'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold">Local Ollama</span>
                    <span
                      className={`w-2 h-2 rounded-full ${
                        serverStatus?.providers?.ollama?.status === 'online'
                          ? 'bg-emerald-400'
                          : 'bg-amber-400'
                      }`}
                    ></span>
                  </div>
                  <span className="text-[10px] text-slate-400 mt-1">
                    Runs on your machine (llama3, mistral, qwen)
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setProvider('gemini');
                    setModel('gemini-2.5-pro');
                  }}
                  className={`p-2.5 rounded-lg border text-left transition flex flex-col justify-between ${
                    provider === 'gemini'
                      ? 'bg-indigo-950/60 border-indigo-500/80 text-indigo-200'
                      : 'bg-slate-950 border-slate-800 text-slate-400 hover:bg-slate-800/50'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold">Gemini Server-Side</span>
                    <span className="w-2 h-2 rounded-full bg-indigo-400"></span>
                  </div>
                  <span className="text-[10px] text-slate-400 mt-1">
                    Backend proxy via @google/genai
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setProvider('openai');
                    setModel('gpt-4o-mini');
                  }}
                  className={`p-2.5 rounded-lg border text-left transition flex flex-col justify-between ${
                    provider === 'openai'
                      ? 'bg-indigo-950/60 border-indigo-500/80 text-indigo-200'
                      : 'bg-slate-950 border-slate-800 text-slate-400 hover:bg-slate-800/50'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold">OpenAI Server-Side</span>
                    <span className="w-2 h-2 rounded-full bg-cyan-400"></span>
                  </div>
                  <span className="text-[10px] text-slate-400 mt-1">
                    gpt-4o / gpt-4o-mini via server proxy
                  </span>
                </button>
              </div>

              {/* Advanced Endpoint & Model Settings */}
              {provider === 'ollama' && (
                <div className="space-y-2 pt-2 border-t border-slate-800 text-xs">
                  <div>
                    <label className="text-slate-400 font-mono text-[11px]">Ollama Endpoint:</label>
                    <input
                      type="text"
                      value={ollamaEndpoint}
                      onChange={(e) => setOllamaEndpoint(e.target.value)}
                      className="w-full mt-1 px-2.5 py-1.5 bg-slate-950 border border-slate-800 rounded text-slate-200 font-mono text-xs focus:outline-none focus:border-indigo-500"
                    />
                  </div>
                  <div>
                    <label className="text-slate-400 font-mono text-[11px]">Model Name:</label>
                    <input
                      type="text"
                      value={model}
                      onChange={(e) => setModel(e.target.value)}
                      placeholder="llama3, mistral, deepseek-r1"
                      className="w-full mt-1 px-2.5 py-1.5 bg-slate-950 border border-slate-800 rounded text-slate-200 font-mono text-xs focus:outline-none focus:border-indigo-500"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Critique Corpus Input */}
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 shadow space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center space-x-1.5">
                  <FileText className="w-3.5 h-3.5 text-amber-400" />
                  <span>Critique Text & Metadata</span>
                </span>

                {/* Preset Picker */}
                <div className="flex items-center space-x-1">
                  <span className="text-[10px] text-slate-500">Presets:</span>
                  <select
                    onChange={(e) => {
                      const idx = parseInt(e.target.value, 10);
                      if (!isNaN(idx) && SAMPLE_CRITIQUES[idx]) {
                        handleSelectSample(SAMPLE_CRITIQUES[idx]);
                      }
                    }}
                    className="bg-slate-950 border border-slate-800 text-slate-300 text-xs rounded px-2 py-1 font-mono focus:outline-none"
                  >
                    {SAMPLE_CRITIQUES.map((s, idx) => (
                      <option key={idx} value={idx}>
                        {s.artist} - {s.work}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 text-xs">
                <div>
                  <label className="text-slate-400 text-[11px]">Artist / Subject:</label>
                  <input
                    type="text"
                    value={artist}
                    onChange={(e) => setArtist(e.target.value)}
                    className="w-full mt-1 px-2.5 py-1.5 bg-slate-950 border border-slate-800 rounded text-slate-200 text-xs focus:outline-none focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className="text-slate-400 text-[11px]">Work Title:</label>
                  <input
                    type="text"
                    value={workTitle}
                    onChange={(e) => setWorkTitle(e.target.value)}
                    className="w-full mt-1 px-2.5 py-1.5 bg-slate-950 border border-slate-800 rounded text-slate-200 text-xs focus:outline-none focus:border-indigo-500"
                  />
                </div>
              </div>

              <div>
                <label className="text-slate-400 text-[11px] flex justify-between">
                  <span>Corpus Text:</span>
                  <span className="font-mono text-[10px] text-slate-500">
                    {reviewText.length} chars
                  </span>
                </label>
                <textarea
                  rows={6}
                  value={reviewText}
                  onChange={(e) => setReviewText(e.target.value)}
                  placeholder="Paste critique, review, or discourse here..."
                  className="w-full mt-1 px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-slate-200 text-xs font-mono leading-relaxed focus:outline-none focus:border-indigo-500 resize-none"
                />
              </div>

              <button
                type="button"
                onClick={handleRunAnalysis}
                disabled={isAnalyzing}
                className="w-full py-2.5 px-4 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-medium text-xs shadow-lg shadow-indigo-600/20 flex items-center justify-center space-x-2 transition disabled:opacity-50"
              >
                {isAnalyzing ? (
                  <>
                    <Activity className="w-4 h-4 animate-spin" />
                    <span>Executing SFL Agent ({provider})...</span>
                  </>
                ) : (
                  <>
                    <Play className="w-4 h-4 fill-current" />
                    <span>Run Standalone SFL Analysis</span>
                  </>
                )}
              </button>

              {errorMessage && (
                <div className="p-2.5 bg-rose-950/80 border border-rose-800 rounded text-xs text-rose-300 font-mono">
                  {errorMessage}
                </div>
              )}
            </div>
          </div>

          {/* Right Results Column */}
          <div className="lg:col-span-7 space-y-5">
            {analysisResult ? (
              <div className="space-y-4">
                {/* Result Summary Bar */}
                <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 shadow flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center space-x-2">
                      <span className="text-sm font-bold text-white">
                        {analysisResult.artist} — {analysisResult.workTitle}
                      </span>
                      <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-indigo-950 text-indigo-300 border border-indigo-800">
                        {analysisResult.executionTimeMs}ms
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      Mode: <span className="text-cyan-400 font-mono">{analysisResult.executionMode}</span> ({analysisResult.provider})
                    </p>
                  </div>

                  {/* SFL Metafunction Breakdown Pills */}
                  <div className="flex items-center space-x-2 text-xs font-mono">
                    <span className="px-2.5 py-1 rounded bg-cyan-950/70 border border-cyan-800 text-cyan-300">
                      Ideational: {analysisResult.summary.ideationalCount}
                    </span>
                    <span className="px-2.5 py-1 rounded bg-magenta-950/70 border border-purple-800 text-purple-300">
                      Interpersonal: {analysisResult.summary.interpersonalCount}
                    </span>
                    <span className="px-2.5 py-1 rounded bg-amber-950/70 border border-amber-800 text-amber-300">
                      Textual: {analysisResult.summary.textualCount}
                    </span>
                    <span
                      className={`px-2.5 py-1 rounded border font-bold ${
                        analysisResult.summary.overallPolarityScore > 0
                          ? 'bg-emerald-950 text-emerald-300 border-emerald-800'
                          : analysisResult.summary.overallPolarityScore < 0
                          ? 'bg-rose-950 text-rose-300 border-rose-800'
                          : 'bg-slate-800 text-slate-300 border-slate-700'
                      }`}
                    >
                      Polarity: {analysisResult.summary.overallPolarityScore > 0 ? '+' : ''}
                      {analysisResult.summary.overallPolarityScore}
                    </span>
                  </div>
                </div>

                {/* 3x3 SFL Metafunction Matrix Quick View */}
                <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 shadow">
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center space-x-1.5">
                      <Layers className="w-3.5 h-3.5 text-cyan-400" />
                      <span>3×3 Metafunction Matrix Alignment</span>
                    </span>
                    {onNavigateToMatrix && (
                      <button
                        onClick={onNavigateToMatrix}
                        className="text-xs text-indigo-400 hover:text-indigo-300 flex items-center space-x-1 font-mono"
                      >
                        <span>Full Matrix Visualizer</span>
                        <ArrowRight className="w-3 h-3" />
                      </button>
                    )}
                  </div>

                  {/* 3x3 Grid rendering */}
                  <div className="grid grid-cols-3 gap-2 text-xs font-mono">
                    {[
                      // Row 0: Ideational (ID)
                      { key: 'ID_IP', label: 'Ideational ⇄ Interpersonal', sub: 'Judgement on Competence' },
                      { key: 'ID_MD', label: 'Ideational ⇄ Mode', sub: 'Circumstantial Modality' },
                      { key: 'ID_TN', label: 'Ideational ⇄ Tenor', sub: 'Subject Matter Relations' },

                      // Row 1: Interpersonal (IP)
                      { key: 'IP_IP', label: 'Interpersonal ⇄ Interpersonal', sub: 'Core Affect & Attitude' },
                      { key: 'IP_MD', label: 'Interpersonal ⇄ Mode', sub: 'Modality / Epistemic Stance' },
                      { key: 'IP_TN', label: 'Interpersonal ⇄ Tenor', sub: 'Graduation & Force' },

                      // Row 2: Textual (TX)
                      { key: 'TX_IP', label: 'Textual ⇄ Interpersonal', sub: 'Discourse Framing & Concession' },
                      { key: 'TX_MD', label: 'Textual ⇄ Mode', sub: 'Thematic Structure' },
                      { key: 'TX_TN', label: 'Textual ⇄ Tenor', sub: 'Dialogic Cohesion' },
                    ].map((cell) => {
                      const count = (analysisResult.summary.matrixDistribution as any)?.[cell.key] || 0;
                      return (
                        <div
                          key={cell.key}
                          className={`p-2.5 rounded-lg border transition ${
                            count > 0
                              ? 'bg-indigo-950/70 border-indigo-500/80 text-indigo-200'
                              : 'bg-slate-950/60 border-slate-800/80 text-slate-500'
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-bold text-[11px] text-cyan-300">{cell.key}</span>
                            <span
                              className={`px-1.5 py-0.2 rounded text-[10px] ${
                                count > 0 ? 'bg-indigo-600 text-white font-bold' : 'bg-slate-800 text-slate-400'
                              }`}
                            >
                              {count}
                            </span>
                          </div>
                          <p className="text-[10px] font-sans text-slate-300 font-medium truncate mt-1">
                            {cell.label}
                          </p>
                          <p className="text-[9px] font-sans text-slate-400 truncate">{cell.sub}</p>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Extracted SFL Appraisal Spans */}
                <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 shadow space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center space-x-1.5">
                      <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                      <span>SFL Appraisal Spans ({analysisResult.spans.length} Extracted)</span>
                    </span>
                    <span className="text-[10px] font-mono text-emerald-400">
                      Isolated character offsets verified
                    </span>
                  </div>

                  <div className="space-y-2 max-h-[360px] overflow-y-auto pr-1">
                    {analysisResult.spans.map((span, idx) => (
                      <div
                        key={span.id || idx}
                        className="bg-slate-950 border border-slate-800/90 rounded-lg p-3 space-y-1.5 text-xs font-mono"
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex items-center space-x-2">
                            <span className="px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 font-bold text-[10px]">
                              #{idx + 1}
                            </span>
                            <span className="px-2 py-0.5 rounded bg-indigo-950 text-indigo-300 border border-indigo-800/80 text-[10px] font-bold">
                              {span.matrixKey}
                            </span>
                            <span className="font-bold text-white text-sm tracking-tight font-sans">
                              "{span.exactText}"
                            </span>
                          </div>

                          <span
                            className={`px-2 py-0.5 rounded text-[10px] uppercase font-bold ${
                              span.polarity === 'positive'
                                ? 'bg-emerald-950 text-emerald-300 border border-emerald-800'
                                : span.polarity === 'negative'
                                ? 'bg-rose-950 text-rose-300 border border-rose-800'
                                : 'bg-slate-800 text-slate-300'
                            }`}
                          >
                            {span.polarity}
                          </span>
                        </div>

                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-400 font-sans">
                          <span>
                            Category: <strong className="text-slate-200">{span.category}</strong> (
                            {span.subtype})
                          </span>
                          <span>
                            Target: <strong className="text-slate-200">{span.appraisedTarget}</strong>
                          </span>
                          <span>
                            Intensity: <strong className="text-slate-200">{(span.intensity * 100).toFixed(0)}%</strong>
                          </span>
                          <span className="font-mono text-[10px] text-slate-500">
                            Offsets: {span.startOffset}..{span.endOffset}
                          </span>
                        </div>

                        <p className="text-[11px] text-slate-300 font-sans italic bg-slate-900/60 p-2 rounded border border-slate-800/50">
                          {span.explanation}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              /* Empty Placeholder State */
              <div className="h-full min-h-[400px] border border-dashed border-slate-800 rounded-xl flex flex-col items-center justify-center p-8 text-center bg-slate-900/30">
                <div className="w-12 h-12 rounded-full bg-indigo-950/60 border border-indigo-800 flex items-center justify-center text-indigo-400 mb-3">
                  <Compass className="w-6 h-6" />
                </div>
                <h3 className="text-sm font-bold text-white">SFL Appraisal Workbench Ready</h3>
                <p className="text-xs text-slate-400 max-w-md mt-1 mb-4">
                  Select a critique sample on the left, pick your provider (Offline SFL Engine, Local Ollama, Gemini, or OpenAI), and run the standalone analysis agent.
                </p>
                <button
                  onClick={handleRunAnalysis}
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-md text-xs font-medium shadow flex items-center space-x-1.5"
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  <span>Analyze Sample Critique Now</span>
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* CLI Emulator View */}
      {activeSubTab === 'cli' && (
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center space-x-1.5">
                <Terminal className="w-4 h-4 text-emerald-400" />
                <span>Interactive Standalone CLI Terminal</span>
              </span>
              <p className="text-xs text-slate-400 mt-0.5">
                Simulates or directly executes <code className="text-emerald-400 font-mono">apps/cli/src/index.ts</code> in the backend.
              </p>
            </div>

            {/* Quick Actions */}
            <div className="flex items-center space-x-2">
              <button
                onClick={() => handleRunCliCommand('status')}
                className="px-2.5 py-1 text-xs rounded bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 font-mono"
              >
                status
              </button>
              <button
                onClick={() => handleRunCliCommand('test')}
                className="px-2.5 py-1 text-xs rounded bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 font-mono"
              >
                test
              </button>
              <button
                onClick={() =>
                  handleRunCliCommand(
                    'analyze --text "A brilliant masterpiece with moving vulnerability." --artist "Radiohead"'
                  )
                }
                className="px-2.5 py-1 text-xs rounded bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 font-mono"
              >
                analyze (demo)
              </button>
            </div>
          </div>

          {/* Terminal Screen */}
          <div className="bg-black/95 rounded-lg border border-slate-800 p-4 font-mono text-xs text-slate-200 min-h-[360px] max-h-[500px] overflow-y-auto space-y-2 select-text shadow-inner">
            <div className="flex items-center space-x-1.5 text-slate-500 pb-2 border-b border-slate-900">
              <span className="w-2.5 h-2.5 rounded-full bg-rose-500/80 inline-block"></span>
              <span className="w-2.5 h-2.5 rounded-full bg-amber-500/80 inline-block"></span>
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500/80 inline-block"></span>
              <span className="text-[11px] ml-2">bash - appraisal-whisperer CLI v1.0.0</span>
            </div>
            <pre className="whitespace-pre-wrap leading-relaxed text-slate-300 font-mono">
              {cliOutput}
            </pre>
          </div>

          {/* Input Bar */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleRunCliCommand();
            }}
            className="flex items-center space-x-2"
          >
            <span className="text-emerald-400 font-mono text-sm font-bold pl-2">$ appraisal-whisperer</span>
            <input
              type="text"
              value={cliInput}
              onChange={(e) => setCliInput(e.target.value)}
              placeholder="e.g. analyze --text 'Brilliant guitar solo' --provider offline"
              className="flex-1 px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-slate-200 font-mono text-xs focus:outline-none focus:border-emerald-500"
            />
            <button
              type="submit"
              disabled={isCliRunning}
              className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-mono font-bold transition disabled:opacity-50"
            >
              {isCliRunning ? 'Executing...' : 'Run'}
            </button>
          </form>
        </div>
      )}

      {/* Architecture Map View */}
      {activeSubTab === 'architecture' && (
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow space-y-6">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center space-x-1.5">
              <Layers className="w-4 h-4 text-cyan-400" />
              <span>Monorepo Architecture: Standalone Agent & Runtimes</span>
            </span>
            <p className="text-xs text-slate-400 mt-1">
              How the standalone agent logic is partitioned for maximum reusability across CLI, HTTP API, web UI, and desktop binaries.
            </p>
          </div>

          {/* Diagram Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
              <div className="flex items-center space-x-2 text-cyan-400 font-bold text-xs font-mono">
                <Cpu className="w-4 h-4" />
                <span>packages/core</span>
              </div>
              <h4 className="text-sm font-bold text-white">Pure Agent Core</h4>
              <p className="text-xs text-slate-400">
                Independent of React. Contains <code className="text-cyan-300 font-mono">AppraisalMapperAgentCore</code>, Martin & White (2005) appraisal theory rules, LLM adapters (Ollama, Gemini, OpenAI), and the offline deterministic SFL engine.
              </p>
              <div className="text-[10px] font-mono text-slate-500 pt-2 border-t border-slate-900">
                Zero UI dependencies • Model agnostic
              </div>
            </div>

            <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
              <div className="flex items-center space-x-2 text-amber-400 font-bold text-xs font-mono">
                <Terminal className="w-4 h-4" />
                <span>apps/cli</span>
              </div>
              <h4 className="text-sm font-bold text-white">Standalone CLI Agent</h4>
              <p className="text-xs text-slate-400">
                Run analysis directly in your terminal, shell scripts, or CI/CD pipelines. Accepts inline text, review files, or piped stdin. Supports <code className="text-amber-300 font-mono">--json</code> output.
              </p>
              <div className="text-[10px] font-mono text-slate-500 pt-2 border-t border-slate-900">
                Executable: npx tsx apps/cli/src/index.ts
              </div>
            </div>

            <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
              <div className="flex items-center space-x-2 text-emerald-400 font-bold text-xs font-mono">
                <Laptop className="w-4 h-4" />
                <span>apps/desktop</span>
              </div>
              <h4 className="text-sm font-bold text-white">Tauri Native Desktop App</h4>
              <p className="text-xs text-slate-400">
                Compiles the UI and agent into a single native binary (<code className="text-emerald-300 font-mono">.app</code>, <code className="text-emerald-300 font-mono">.exe</code>, <code className="text-emerald-300 font-mono">.AppImage</code>). Directly talks to local Ollama with zero browser CORS blocks.
              </p>
              <div className="text-[10px] font-mono text-slate-500 pt-2 border-t border-slate-900">
                Single executable • ~30MB footprint
              </div>
            </div>
          </div>

          {/* Directory Tree Breakdown */}
          <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 font-mono text-xs text-slate-300 space-y-1">
            <div className="text-indigo-400 font-bold mb-2">Workspace Layout:</div>
            <div>appraisal-whisperer/</div>
            <div>├── <strong className="text-cyan-300">packages/core/</strong>         # Pure SFL agent logic (types, prompts, adapters, engine)</div>
            <div>├── <strong className="text-cyan-300">packages/server/</strong>       # Local HTTP API (express/hono wrapper)</div>
            <div>├── <strong className="text-amber-300">apps/cli/</strong>              # Terminal CLI executable entrypoint</div>
            <div>├── <strong className="text-emerald-300">apps/desktop/</strong>          # Tauri native desktop harness (Rust + Cargo)</div>
            <div>├── <strong className="text-indigo-300">pipeline/</strong>              # Python 3x3 matrix pipeline (governor ⇄ worker)</div>
            <div>└── <strong className="text-indigo-300">src/</strong>                   # Vite + React matrix & agent workbench</div>
          </div>
        </div>
      )}

      {/* HTTP API & Desktop Packaging View */}
      {activeSubTab === 'api' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* HTTP API Explorer */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center space-x-1.5">
                <Server className="w-4 h-4 text-cyan-400" />
                <span>Local HTTP API (POST /api/analyze)</span>
              </span>
              <button
                onClick={() => {
                  navigator.clipboard.writeText(curlSnippet);
                  setCopiedCurl(true);
                  setTimeout(() => setCopiedCurl(false), 2000);
                }}
                className="flex items-center space-x-1 px-2.5 py-1 text-xs rounded bg-slate-800 text-slate-300 hover:bg-slate-700 transition"
              >
                {copiedCurl ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                    <span className="text-emerald-400">Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5 text-slate-400" />
                    <span>Copy cURL</span>
                  </>
                )}
              </button>
            </div>

            <p className="text-xs text-slate-400">
              Any external application or agent can call your local server over HTTP. No OpenAI key is needed in the browser.
            </p>

            <pre className="bg-slate-950 p-3 rounded-lg border border-slate-800 font-mono text-[11px] text-cyan-300 overflow-x-auto leading-relaxed">
              {curlSnippet}
            </pre>

            <div className="pt-2 border-t border-slate-800 text-xs text-slate-400 space-y-1">
              <div className="font-bold text-slate-300">Available Endpoints:</div>
              <div>• <code className="text-cyan-300">POST /api/analyze</code> - Runs SFL appraisal agent</div>
              <div>• <code className="text-cyan-300">GET /api/agent/status</code> - Checks Ollama & cloud model status</div>
              <div>• <code className="text-cyan-300">POST /api/run-python-tests</code> - Runs 3x3 matrix test harness</div>
              <div>• <code className="text-cyan-300">POST /api/run-cli-command</code> - Executes CLI commands</div>
            </div>
          </div>

          {/* Desktop Packaging Guide */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center space-x-1.5">
                <Monitor className="w-4 h-4 text-emerald-400" />
                <span>Tauri Desktop Single-Binary Build</span>
              </span>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-950 text-emerald-300 border border-emerald-800">
                macOS / Windows / Linux
              </span>
            </div>

            <p className="text-xs text-slate-400">
              Package Appraisal Whisperer as a single double-clickable desktop app with no browser window or external server required.
            </p>

            <div className="bg-slate-950 p-3 rounded-lg border border-slate-800 font-mono text-[11px] text-emerald-300 space-y-1.5">
              <div className="text-slate-500"># 1. Install Tauri CLI (if not installed)</div>
              <div>npm install -g @tauri-apps/cli</div>
              <div className="text-slate-500 mt-2"># 2. Build the desktop app in production mode</div>
              <div>npm run build</div>
              <div>npx tauri build</div>
              <div className="text-slate-500 mt-2"># 3. Output is in apps/desktop/src-tauri/target/release/</div>
            </div>

            <div className="pt-2 border-t border-slate-800 text-xs text-slate-400 space-y-1">
              <div className="font-bold text-slate-300">Desktop Advantages:</div>
              <div>• Direct connection to local Ollama on port 11434</div>
              <div>• No browser CORS restrictions or extensions required</div>
              <div>• 100% offline private local text critique analysis</div>
            </div>
          </div>
        </div>
      )}

      {/* User Guide & Capabilities View */}
      {activeSubTab === 'quickstart' && (
        <div className="space-y-6">
          {/* Welcome Header */}
          <div className="bg-gradient-to-r from-indigo-950/70 via-slate-900 to-cyan-950/70 border border-indigo-800/60 rounded-xl p-6 shadow-xl space-y-3">
            <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-indigo-900/60 border border-indigo-700 text-indigo-300 text-xs font-mono">
              <Zap className="w-3.5 h-3.5 text-indigo-400" />
              <span>User Guide & Capabilities Blueprint</span>
            </div>
            <h3 className="text-2xl font-bold text-white tracking-tight">
              What is Appraisal Whisperer & How to Use It
            </h3>
            <p className="text-sm text-slate-300 max-w-3xl leading-relaxed">
              <strong>Appraisal Whisperer</strong> is a standalone linguistic engine and visual workbench that analyzes evaluative language in text critiques, art/music reviews, and essays using <strong>Systemic Functional Linguistics (SFL) Appraisal Theory</strong> (Martin & White, 2005) and Halliday's <strong>3×3 Metafunction Matrix</strong> (Ideational, Interpersonal, Textual).
            </p>
          </div>

          {/* 4 Pillars Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* Pillar 1: What are users to do with it? */}
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-3 shadow">
              <div className="flex items-center space-x-2 text-indigo-400 font-bold text-sm">
                <Compass className="w-4 h-4" />
                <span>1. What Are Users to Do With It?</span>
              </div>
              <p className="text-xs text-slate-400 leading-relaxed">
                As a user, researcher, or developer, you use Appraisal Whisperer to unpack the subjective stance, emotional charge, and aesthetic judgments embedded in any critique:
              </p>
              <div className="space-y-2 text-xs font-sans">
                <div className="flex items-start space-x-2 bg-slate-950/80 p-2.5 rounded border border-slate-800">
                  <span className="w-5 h-5 rounded-full bg-indigo-950 text-indigo-300 flex items-center justify-center font-bold text-[10px] shrink-0 border border-indigo-700">1</span>
                  <div>
                    <strong className="text-slate-200">Test or Paste a Critique:</strong> Select one of the preset critiques (Kid A review, Francis Bacon exhibition, or a skeptical critique) or paste your own discourse.
                  </div>
                </div>
                <div className="flex items-start space-x-2 bg-slate-950/80 p-2.5 rounded border border-slate-800">
                  <span className="w-5 h-5 rounded-full bg-indigo-950 text-indigo-300 flex items-center justify-center font-bold text-[10px] shrink-0 border border-indigo-700">2</span>
                  <div>
                    <strong className="text-slate-200">Pick Your Execution Mode:</strong> Choose between instant 100% Offline mode (0 keys), local Ollama (private on your hardware), or cloud Gemini/OpenAI.
                  </div>
                </div>
                <div className="flex items-start space-x-2 bg-slate-950/80 p-2.5 rounded border border-slate-800">
                  <span className="w-5 h-5 rounded-full bg-indigo-950 text-indigo-300 flex items-center justify-center font-bold text-[10px] shrink-0 border border-indigo-700">3</span>
                  <div>
                    <strong className="text-slate-200">Inspect Results & Matrix:</strong> Examine the extracted appraisal spans, polarity scores, and see evidence mapped directly into the 3×3 matrix coordinates.
                  </div>
                </div>
                <div className="flex items-start space-x-2 bg-slate-950/80 p-2.5 rounded border border-slate-800">
                  <span className="w-5 h-5 rounded-full bg-indigo-950 text-indigo-300 flex items-center justify-center font-bold text-[10px] shrink-0 border border-indigo-700">4</span>
                  <div>
                    <strong className="text-slate-200">Run Headless via CLI or API:</strong> Integrate into your terminal pipelines via <code className="text-cyan-300 font-mono">npm run cli analyze</code> or call <code className="text-cyan-300 font-mono">POST /api/analyze</code>.
                  </div>
                </div>
              </div>
            </div>

            {/* Pillar 2: What can users do? */}
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-3 shadow">
              <div className="flex items-center space-x-2 text-cyan-400 font-bold text-sm">
                <ShieldCheck className="w-4 h-4" />
                <span>2. What Can Users Do? (Capabilities)</span>
              </div>
              <p className="text-xs text-slate-400 leading-relaxed">
                Appraisal Whisperer executes endogenous linguistic analysis across discourse:
              </p>
              <div className="space-y-1.5 text-xs text-slate-300">
                <div className="flex items-center space-x-2">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                  <span><strong>Fine-Grained SFL Taxonomy:</strong> Isolates <em>Attitude</em> (Affect, Judgement, Appreciation), <em>Engagement</em> (Monogloss vs Heterogloss), and <em>Graduation</em> (Force, Focus).</span>
                </div>
                <div className="flex items-center space-x-2">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                  <span><strong>3×3 Metafunction Alignment:</strong> Coordinates spans across Ideational, Interpersonal, and Textual metafunctions with 9 explicit keys (<code className="text-cyan-300 font-mono">IP_IP</code> to <code className="text-cyan-300 font-mono">TX_MD</code>).</span>
                </div>
                <div className="flex items-center space-x-2">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                  <span><strong>Strict Evidence Isolation:</strong> Verifies exact character offsets (<code className="text-cyan-300 font-mono">startOffset..endOffset</code>) directly against the corpus.</span>
                </div>
                <div className="flex items-center space-x-2">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                  <span><strong>100% Offline Heuristic Engine:</strong> Built-in SFL lexicon & syntactic parser that executes instantly with 0 external network calls.</span>
                </div>
                <div className="flex items-center space-x-2">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                  <span><strong>Terminal CLI Runner:</strong> Interactive CLI console in browser + real node script <code className="text-cyan-300 font-mono">appraisal-whisperer</code> with JSON output.</span>
                </div>
                <div className="flex items-center space-x-2">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                  <span><strong>Python Matrix Pipeline Verification:</strong> Integrated 11-test pytest suite guaranteeing mathematical invariants and abstention handling.</span>
                </div>
              </div>
            </div>

            {/* Pillar 3: What are the requirements? */}
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-3 shadow">
              <div className="flex items-center space-x-2 text-emerald-400 font-bold text-sm">
                <Check className="w-4 h-4" />
                <span>3. What Are the Requirements?</span>
              </div>
              <p className="text-xs text-slate-400 leading-relaxed">
                Appraisal Whisperer is designed with a <strong>graceful zero-dependency baseline</strong>:
              </p>
              <div className="space-y-2 text-xs font-mono">
                <div className="p-2.5 rounded bg-slate-950 border border-slate-800">
                  <div className="flex items-center justify-between text-emerald-300 font-bold">
                    <span>Default Web & Offline Mode:</span>
                    <span>Zero Requirements</span>
                  </div>
                  <p className="text-slate-400 text-[11px] font-sans mt-0.5">
                    No API keys, no downloads, no credit card. Works immediately in your web browser.
                  </p>
                </div>
                <div className="p-2.5 rounded bg-slate-950 border border-slate-800">
                  <div className="flex items-center justify-between text-cyan-300 font-bold">
                    <span>Local Ollama Mode (Optional):</span>
                    <span>Ollama Daemon</span>
                  </div>
                  <p className="text-slate-400 text-[11px] font-sans mt-0.5">
                    Requires Ollama running locally (<code className="text-slate-300">http://localhost:11434</code>) with e.g. <code className="text-slate-300">ollama run llama3</code>.
                  </p>
                </div>
                <div className="p-2.5 rounded bg-slate-950 border border-slate-800">
                  <div className="flex items-center justify-between text-indigo-300 font-bold">
                    <span>Cloud LLM Mode (Optional):</span>
                    <span>API Key</span>
                  </div>
                  <p className="text-slate-400 text-[11px] font-sans mt-0.5">
                    Requires <code className="text-slate-300">GEMINI_API_KEY</code> or <code className="text-slate-300">OPENAI_API_KEY</code> configured in environment secrets.
                  </p>
                </div>
                <div className="p-2.5 rounded bg-slate-950 border border-slate-800">
                  <div className="flex items-center justify-between text-amber-300 font-bold">
                    <span>Desktop App Compilation (Optional):</span>
                    <span>Rust / Cargo</span>
                  </div>
                  <p className="text-slate-400 text-[11px] font-sans mt-0.5">
                    Only required if compiling the native Tauri desktop binary (<code className="text-slate-300">npx tauri build</code>).
                  </p>
                </div>
              </div>
            </div>

            {/* Pillar 4: SFL Linguistic Quick Reference */}
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-3 shadow">
              <div className="flex items-center space-x-2 text-amber-400 font-bold text-sm">
                <BookOpen className="w-4 h-4" />
                <span>4. SFL Appraisal Quick Reference</span>
              </div>
              <p className="text-xs text-slate-400 leading-relaxed">
                Appraisal Whisperer operates on the Martin & White (2005) system:
              </p>
              <div className="grid grid-cols-3 gap-2 text-xs font-mono">
                <div className="p-2 rounded bg-slate-950 border border-slate-800">
                  <span className="font-bold text-cyan-300 block">Attitude</span>
                  <span className="text-[10px] text-slate-400 font-sans block mt-1">
                    <strong>Affect:</strong> Emotional feelings<br/>
                    <strong>Judgement:</strong> Moral/ethical behavior<br/>
                    <strong>Appreciation:</strong> Aesthetic evaluation
                  </span>
                </div>
                <div className="p-2 rounded bg-slate-950 border border-slate-800">
                  <span className="font-bold text-purple-300 block">Engagement</span>
                  <span className="text-[10px] text-slate-400 font-sans block mt-1">
                    <strong>Monogloss:</strong> Bare assertion<br/>
                    <strong>Heterogloss:</strong> Dialogic space (Entertain, Attribute, Proclaim, Disclaim)
                  </span>
                </div>
                <div className="p-2 rounded bg-slate-950 border border-slate-800">
                  <span className="font-bold text-amber-300 block">Graduation</span>
                  <span className="text-[10px] text-slate-400 font-sans block mt-1">
                    <strong>Force:</strong> Raising/lowering intensity & volume<br/>
                    <strong>Focus:</strong> Sharpening/softening categorical boundaries
                  </span>
                </div>
              </div>

              <div className="pt-2 border-t border-slate-800 flex items-center justify-between text-xs">
                <span className="text-slate-400">Ready to test?</span>
                <button
                  onClick={() => setActiveSubTab('analysis')}
                  className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded text-xs font-medium flex items-center space-x-1"
                >
                  <span>Open Agent Studio</span>
                  <ArrowRight className="w-3 h-3" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

