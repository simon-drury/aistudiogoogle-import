import React, { useState, useMemo } from 'react';
import { Header } from './components/Header';
import { PlaygroundStudio } from './components/PlaygroundStudio';
import { ColabRunner } from './components/ColabRunner';
import { MatrixVisualizer } from './components/MatrixVisualizer';
import { CodebaseViewer } from './components/CodebaseViewer';
import { WorkflowGuide } from './components/WorkflowGuideModal';
import { StandaloneAgentStudio } from './components/StandaloneAgentStudio';
import {
  DEFAULT_PIPELINE_PY,
  DEFAULT_TEST_PIPELINE_PY,
  DEFAULT_CONFTEST_PY
} from './data/matrixDefaultCode';
import { runPytestSuite } from './services/matrixEngine';
import { VirtualFile, TestSuiteRun } from './types/pipeline';

export default function App() {
  const [activeTab, setActiveTab] = useState<'standalone' | 'playground' | 'colab' | 'codebase' | 'matrix' | 'guide'>('standalone');
  const [notification, setNotification] = useState<{ message: string; type: 'success' | 'error' | 'info' } | null>(null);

  // In-memory virtual filesystem for the matrix pipeline project
  const [files, setFiles] = useState<Record<string, VirtualFile>>({
    'pipeline/matrix_pipeline.py': {
      path: 'pipeline/matrix_pipeline.py',
      name: 'matrix_pipeline.py',
      language: 'python',
      content: DEFAULT_PIPELINE_PY,
      initialContent: DEFAULT_PIPELINE_PY,
    },
    'tests/test_matrix_pipeline.py': {
      path: 'tests/test_matrix_pipeline.py',
      name: 'test_matrix_pipeline.py',
      language: 'python',
      content: DEFAULT_TEST_PIPELINE_PY,
      initialContent: DEFAULT_TEST_PIPELINE_PY,
    },
    'tests/conftest.py': {
      path: 'tests/conftest.py',
      name: 'conftest.py',
      language: 'python',
      content: DEFAULT_CONFTEST_PY,
      initialContent: DEFAULT_CONFTEST_PY,
    },
  });

  // Re-run test suite whenever pipeline code changes
  const suiteRun: TestSuiteRun = useMemo(() => {
    const pipelineCode = files['pipeline/matrix_pipeline.py']?.content || '';
    return runPytestSuite(pipelineCode);
  }, [files]);

  const showNotification = (message: string, type: 'success' | 'error' | 'info' = 'info') => {
    setNotification({ message, type });
    setTimeout(() => setNotification(null), 3500);
  };

  const handleApplyDiff = (filePath: string, newContent: string) => {
    setFiles((prev) => ({
      ...prev,
      [filePath]: {
        ...prev[filePath],
        content: newContent,
      },
    }));
    showNotification(`Applied diff patch to ${filePath}`, 'success');
  };

  const handleUpdateFile = (filePath: string, newContent: string) => {
    setFiles((prev) => ({
      ...prev,
      [filePath]: {
        ...prev[filePath],
        content: newContent,
      },
    }));
  };

  const handleResetFile = (filePath: string) => {
    setFiles((prev) => ({
      ...prev,
      [filePath]: {
        ...prev[filePath],
        content: prev[filePath].initialContent,
      },
    }));
    showNotification(`Reverted ${filePath} to baseline`, 'info');
  };

  const handleResetCodebase = () => {
    setFiles({
      'pipeline/matrix_pipeline.py': {
        path: 'pipeline/matrix_pipeline.py',
        name: 'matrix_pipeline.py',
        language: 'python',
        content: DEFAULT_PIPELINE_PY,
        initialContent: DEFAULT_PIPELINE_PY,
      },
      'tests/test_matrix_pipeline.py': {
        path: 'tests/test_matrix_pipeline.py',
        name: 'test_matrix_pipeline.py',
        language: 'python',
        content: DEFAULT_TEST_PIPELINE_PY,
        initialContent: DEFAULT_TEST_PIPELINE_PY,
      },
      'tests/conftest.py': {
        path: 'tests/conftest.py',
        name: 'conftest.py',
        language: 'python',
        content: DEFAULT_CONFTEST_PY,
        initialContent: DEFAULT_CONFTEST_PY,
      },
    });
    showNotification('Reset entire matrix codebase to baseline', 'info');
  };

  const handleInjectRegression = () => {
    // Deliberately regress Interpersonal -> Interpretational to show Colab failure loop
    const target = 'pipeline/matrix_pipeline.py';
    const regressed = files[target].content.replace(
      '("Ideational", "Interpersonal", "Textual")',
      '("Ideational", "Interpretational", "Textual")'
    );
    setFiles((prev) => ({
      ...prev,
      [target]: {
        ...prev[target],
        content: regressed,
      },
    }));
    showNotification('Injected regression: Reverted Interpersonal to Interpretational', 'error');
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans selection:bg-indigo-500/30">
      {/* App Header & Navigation */}
      <Header
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        passedTestsCount={suiteRun.passed}
        totalTestsCount={suiteRun.total}
        onRunPytest={() => {
          setActiveTab('colab');
          showNotification('Ran pytest session: ' + suiteRun.passed + '/' + suiteRun.total + ' passed', 'info');
        }}
        onResetCodebase={handleResetCodebase}
      />

      {/* Toast Notification */}
      {notification && (
        <div className="fixed bottom-6 right-6 z-50 animate-bounce duration-300">
          <div
            className={`px-4 py-2.5 rounded-lg text-xs font-mono shadow-xl border flex items-center space-x-2 ${
              notification.type === 'success'
                ? 'bg-emerald-950 text-emerald-200 border-emerald-700'
                : notification.type === 'error'
                ? 'bg-rose-950 text-rose-200 border-rose-700'
                : 'bg-indigo-950 text-indigo-200 border-indigo-700'
            }`}
          >
            <span>{notification.message}</span>
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {activeTab === 'standalone' && (
          <StandaloneAgentStudio onNavigateToMatrix={() => setActiveTab('matrix')} />
        )}

        {activeTab === 'playground' && (
          <PlaygroundStudio
            files={files}
            onApplyDiff={handleApplyDiff}
            onNavigateToColab={() => setActiveTab('colab')}
          />
        )}

        {activeTab === 'colab' && (
          <ColabRunner
            suiteRun={suiteRun}
            onRunTests={() => {
              showNotification(`pytest complete: ${suiteRun.passed}/${suiteRun.total} passed`, suiteRun.failed === 0 ? 'success' : 'error');
            }}
            onRevertCode={handleResetCodebase}
            onInjectRegression={handleInjectRegression}
            onNavigateToPlayground={() => setActiveTab('playground')}
          />
        )}

        {activeTab === 'matrix' && <MatrixVisualizer />}

        {activeTab === 'codebase' && (
          <CodebaseViewer
            files={files}
            onUpdateFile={handleUpdateFile}
            onResetFile={handleResetFile}
          />
        )}

        {activeTab === 'guide' && (
          <WorkflowGuide onGoToPlayground={() => setActiveTab('playground')} />
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-900 bg-slate-950/80 py-4 text-center text-xs text-slate-500 font-mono">
        Gemini 2.5 Pro Diff Protocol • 3×3 Matrix Pipeline • Colab Execution Loop
      </footer>
    </div>
  );
}
