import { useState } from 'react';
import { uploadAndCompare } from './api';
import UploadZone from './components/UploadZone/UploadZone';
import FileTree from './components/FileTree/FileTree';
import DiffViewer from './components/DiffViewer/DiffViewer';
import ComparisonHeader from './components/ComparisonHeader/ComparisonHeader';
import HistoryList from './components/HistoryList/HistoryList';
import './App.css';
import { Analytics } from "@vercel/analytics/react"

export default function App() {
  // Pages: 'upload', 'comparison', 'history'
  const [page, setPage] = useState('upload');
  const [comparison, setComparison] = useState(null);
  const [selectedEntry, setSelectedEntry] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleCompare = async (originalFile, modifiedFile) => {
    setLoading(true);
    setError('');
    try {
      const result = await uploadAndCompare(originalFile, modifiedFile);
      setComparison(result);
      setSelectedEntry(null);
      setPage('comparison');

      // Auto-select first changed file
      const firstChanged = result.entries.find(
        (e) => !e.is_directory && e.status !== 'unchanged'
      );
      if (firstChanged) setSelectedEntry(firstChanged);
    } catch (err) {
      setError(err.message);
      throw err; // Let UploadZone handle the error display
    } finally {
      setLoading(false);
    }
  };

  const handleHistorySelect = (data) => {
    setComparison(data);
    setSelectedEntry(null);
    setPage('comparison');

    const firstChanged = data.entries.find(
      (e) => !e.is_directory && e.status !== 'unchanged'
    );
    if (firstChanged) setSelectedEntry(firstChanged);
  };

  const handleBack = () => {
    setPage('upload');
    setComparison(null);
    setSelectedEntry(null);
  };

  const handleFileSelect = (entry) => {
    if (!entry.is_directory) {
      setSelectedEntry(entry);
    }
  };

  return (
    <div className="app">
      {/* Navbar */}
      <nav className="navbar">
        <div className="navbar__brand">
          <span className="navbar__brand-icon">⚡</span>
          <span>ZipDiff</span>
        </div>
        <div className="navbar__nav">
          <button
            className={`navbar__link ${page === 'upload' ? 'navbar__link--active' : ''}`}
            onClick={() => setPage('upload')}
          >
            Compare
          </button>
          <button
            className={`navbar__link ${page === 'history' ? 'navbar__link--active' : ''}`}
            onClick={() => setPage('history')}
          >
            History
          </button>
        </div>
      </nav>

      {/* Loading Overlay */}
      {loading && (
        <div className="loading-overlay">
          <div className="spinner spinner--large"></div>
          <div className="loading-overlay__text">Comparing files…</div>
          <div className="loading-overlay__sub">Extracting and analyzing differences</div>
        </div>
      )}

      {/* Main Content */}
      <main className="main-content">
        {page === 'upload' && (
          <div className="landing">
            <div className="landing__hero">
              <span className="landing__hero-icon">🔍</span>
              <h1>Compare ZIP Files</h1>
              <p>
                Upload two ZIP archives and instantly see every change — added, deleted,
                and modified files — in a beautiful git-style diff view.
              </p>
            </div>
            <UploadZone onCompare={handleCompare} loading={loading} />
          </div>
        )}

        {page === 'history' && (
          <HistoryList onSelect={handleHistorySelect} />
        )}

        {page === 'comparison' && comparison && (
          <div className="comparison-view">
            <ComparisonHeader comparison={comparison} onBack={handleBack} />
            <div className="comparison-view__body">
              <FileTree
                entries={comparison.entries}
                selectedPath={selectedEntry?.file_path}
                onSelect={handleFileSelect}
                summary={comparison.summary}
              />
              <DiffViewer entry={selectedEntry} />
            </div>
          </div>
        )}
      </main>
      <Analytics />
    </div>
  );
}
