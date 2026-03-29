import { useState, useMemo } from 'react';
import hljs from 'highlight.js/lib/core';
import javascript from 'highlight.js/lib/languages/javascript';
import python from 'highlight.js/lib/languages/python';
import xml from 'highlight.js/lib/languages/xml';
import css from 'highlight.js/lib/languages/css';
import json from 'highlight.js/lib/languages/json';
import typescript from 'highlight.js/lib/languages/typescript';
import markdown from 'highlight.js/lib/languages/markdown';
import yaml from 'highlight.js/lib/languages/yaml';
import bash from 'highlight.js/lib/languages/bash';
import sql from 'highlight.js/lib/languages/sql';
import java from 'highlight.js/lib/languages/java';
import 'highlight.js/styles/github-dark.css';
import './DiffViewer.css';

// Register languages
hljs.registerLanguage('javascript', javascript);
hljs.registerLanguage('js', javascript);
hljs.registerLanguage('jsx', javascript);
hljs.registerLanguage('python', python);
hljs.registerLanguage('py', python);
hljs.registerLanguage('html', xml);
hljs.registerLanguage('xml', xml);
hljs.registerLanguage('svg', xml);
hljs.registerLanguage('css', css);
hljs.registerLanguage('json', json);
hljs.registerLanguage('typescript', typescript);
hljs.registerLanguage('ts', typescript);
hljs.registerLanguage('tsx', typescript);
hljs.registerLanguage('markdown', markdown);
hljs.registerLanguage('md', markdown);
hljs.registerLanguage('yaml', yaml);
hljs.registerLanguage('yml', yaml);
hljs.registerLanguage('bash', bash);
hljs.registerLanguage('sh', bash);
hljs.registerLanguage('sql', sql);
hljs.registerLanguage('java', java);

/**
 * Detect language from file extension.
 */
function detectLanguage(filePath) {
  const ext = filePath.split('.').pop()?.toLowerCase();
  const langMap = {
    js: 'javascript', jsx: 'javascript', mjs: 'javascript', cjs: 'javascript',
    ts: 'typescript', tsx: 'typescript',
    py: 'python', pyw: 'python',
    html: 'html', htm: 'html', xml: 'xml', svg: 'svg',
    css: 'css', scss: 'css', less: 'css',
    json: 'json',
    md: 'markdown', mdx: 'markdown',
    yml: 'yaml', yaml: 'yaml',
    sh: 'bash', bash: 'bash', zsh: 'bash',
    sql: 'sql',
    java: 'java',
  };
  return langMap[ext] || null;
}

/**
 * Syntax-highlight a single line of code.
 */
function highlightLine(text, language) {
  if (!language || !text.trim()) return escapeHtml(text);
  try {
    const result = hljs.highlight(text, { language, ignoreIllegals: true });
    return result.value;
  } catch {
    return escapeHtml(text);
  }
}

function escapeHtml(str) {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/**
 * Parse unified diff text into structured lines.
 */
function parseDiffLines(diffText) {
  if (!diffText) return [];
  const rawLines = diffText.split('\n');
  const parsed = [];
  let oldLine = 0;
  let newLine = 0;

  for (const line of rawLines) {
    if (line.startsWith('---') || line.startsWith('+++')) {
      continue; // Skip file headers
    }
    if (line.startsWith('@@')) {
      // Parse hunk header: @@ -oldStart,oldCount +newStart,newCount @@
      const match = line.match(/@@ -(\d+)(?:,\d+)? \+(\d+)(?:,\d+)? @@(.*)/);
      if (match) {
        oldLine = parseInt(match[1], 10);
        newLine = parseInt(match[2], 10);
        parsed.push({ type: 'hunk', text: line, oldNum: null, newNum: null });
      }
      continue;
    }

    if (line.startsWith('+')) {
      parsed.push({ type: 'add', text: line.slice(1), oldNum: null, newNum: newLine });
      newLine++;
    } else if (line.startsWith('-')) {
      parsed.push({ type: 'del', text: line.slice(1), oldNum: oldLine, newNum: null });
      oldLine++;
    } else {
      // Context line (starts with space or is empty)
      const text = line.startsWith(' ') ? line.slice(1) : line;
      parsed.push({ type: 'context', text, oldNum: oldLine, newNum: newLine });
      oldLine++;
      newLine++;
    }
  }

  return parsed;
}

/**
 * Convert parsed lines to side-by-side pairs.
 */
function toSideBySide(parsedLines) {
  const pairs = [];
  let i = 0;

  while (i < parsedLines.length) {
    const line = parsedLines[i];

    if (line.type === 'hunk') {
      pairs.push({ left: { ...line }, right: { ...line } });
      i++;
      continue;
    }

    if (line.type === 'context') {
      pairs.push({ left: { ...line }, right: { ...line } });
      i++;
      continue;
    }

    // Collect consecutive del/add blocks
    const dels = [];
    const adds = [];

    while (i < parsedLines.length && parsedLines[i].type === 'del') {
      dels.push(parsedLines[i]);
      i++;
    }
    while (i < parsedLines.length && parsedLines[i].type === 'add') {
      adds.push(parsedLines[i]);
      i++;
    }

    const maxLen = Math.max(dels.length, adds.length);
    for (let j = 0; j < maxLen; j++) {
      pairs.push({
        left: j < dels.length ? dels[j] : { type: 'empty', text: '', oldNum: null, newNum: null },
        right: j < adds.length ? adds[j] : { type: 'empty', text: '', oldNum: null, newNum: null },
      });
    }
  }

  return pairs;
}

function formatSize(bytes) {
  if (bytes === null || bytes === undefined) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function StatusBadge({ status }) {
  return <span className={`badge badge--${status}`}>{status}</span>;
}

/* ================================================================
   UNIFIED VIEW
   ================================================================ */
function UnifiedView({ parsedLines, language }) {
  return (
    <div className="diff-viewer__unified">
      <table>
        <tbody>
          {parsedLines.map((line, idx) => {
            const lineClass =
              line.type === 'add' ? 'diff-line--add' :
              line.type === 'del' ? 'diff-line--del' :
              line.type === 'hunk' ? 'diff-line--hunk' :
              'diff-line--context';

            return (
              <tr key={idx} className={lineClass}>
                <td className="diff-viewer__line-num">
                  {line.oldNum ?? ''}
                </td>
                <td className="diff-viewer__line-num">
                  {line.newNum ?? ''}
                </td>
                <td className="diff-viewer__line-marker">
                  {line.type === 'add' ? '+' : line.type === 'del' ? '−' : line.type === 'hunk' ? '••' : ''}
                </td>
                <td
                  className="diff-viewer__line-content"
                  dangerouslySetInnerHTML={{
                    __html: line.type === 'hunk'
                      ? escapeHtml(line.text)
                      : highlightLine(line.text, language)
                  }}
                />
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

/* ================================================================
   SIDE-BY-SIDE VIEW
   ================================================================ */
function SideBySideView({ parsedLines, language }) {
  const pairs = useMemo(() => toSideBySide(parsedLines), [parsedLines]);

  return (
    <div className="diff-viewer__side-by-side">
      {/* Left (Old) */}
      <div className="diff-viewer__side-panel">
        <div className="diff-viewer__side-label">Original</div>
        <table>
          <tbody>
            {pairs.map((pair, idx) => {
              const line = pair.left;
              const lineClass =
                line.type === 'del' ? 'side-line--del' :
                line.type === 'hunk' ? 'side-line--hunk' :
                line.type === 'empty' ? 'side-line--empty' :
                '';

              return (
                <tr key={idx} className={lineClass}>
                  <td className="diff-viewer__line-num">
                    {line.type === 'del' || line.type === 'context' ? (line.oldNum ?? '') : ''}
                  </td>
                  <td
                    className="diff-viewer__line-content"
                    dangerouslySetInnerHTML={{
                      __html: line.type === 'hunk'
                        ? escapeHtml(line.text)
                        : line.type === 'empty'
                        ? '&nbsp;'
                        : highlightLine(line.text, language)
                    }}
                  />
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Right (New) */}
      <div className="diff-viewer__side-panel">
        <div className="diff-viewer__side-label">Modified</div>
        <table>
          <tbody>
            {pairs.map((pair, idx) => {
              const line = pair.right;
              const lineClass =
                line.type === 'add' ? 'side-line--add' :
                line.type === 'hunk' ? 'side-line--hunk' :
                line.type === 'empty' ? 'side-line--empty' :
                '';

              return (
                <tr key={idx} className={lineClass}>
                  <td className="diff-viewer__line-num">
                    {line.type === 'add' || line.type === 'context' ? (line.newNum ?? '') : ''}
                  </td>
                  <td
                    className="diff-viewer__line-content"
                    dangerouslySetInnerHTML={{
                      __html: line.type === 'hunk'
                        ? escapeHtml(line.text)
                        : line.type === 'empty'
                        ? '&nbsp;'
                        : highlightLine(line.text, language)
                    }}
                  />
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/* ================================================================
   DIFF VIEWER (Main Export)
   ================================================================ */
export default function DiffViewer({ entry }) {
  const [viewMode, setViewMode] = useState('unified');

  if (!entry) {
    return (
      <div className="diff-viewer">
        <div className="diff-viewer__empty">
          <div className="diff-viewer__empty-icon">📄</div>
          <div className="diff-viewer__empty-text">Select a file from the tree to view differences</div>
        </div>
      </div>
    );
  }

  const language = detectLanguage(entry.file_path);
  const parsedLines = useMemo(() => parseDiffLines(entry.diff_text), [entry.diff_text]);

  return (
    <div className="diff-viewer">
      {/* File header bar */}
      <div className="diff-viewer__file-header">
        <span className="diff-viewer__file-path">{entry.file_path}</span>
        <StatusBadge status={entry.status} />

        {(entry.additions > 0 || entry.deletions > 0) && (
          <div className="diff-viewer__file-stats">
            {entry.additions > 0 && (
              <span className="diff-viewer__stat diff-viewer__stat--additions">+{entry.additions}</span>
            )}
            {entry.deletions > 0 && (
              <span className="diff-viewer__stat diff-viewer__stat--deletions">−{entry.deletions}</span>
            )}
          </div>
        )}

        {(entry.old_size !== null || entry.new_size !== null) && (
          <span className="diff-viewer__file-size">
            {entry.old_size !== null ? formatSize(entry.old_size) : '0 B'}
            {' → '}
            {entry.new_size !== null ? formatSize(entry.new_size) : '0 B'}
          </span>
        )}

        {/* View toggle */}
        {!entry.is_binary && entry.diff_text && (
          <div className="diff-viewer__toggle">
            <button
              className={`diff-viewer__toggle-btn ${viewMode === 'unified' ? 'diff-viewer__toggle-btn--active' : ''}`}
              onClick={() => setViewMode('unified')}
            >
              Unified
            </button>
            <button
              className={`diff-viewer__toggle-btn ${viewMode === 'split' ? 'diff-viewer__toggle-btn--active' : ''}`}
              onClick={() => setViewMode('split')}
            >
              Side by Side
            </button>
          </div>
        )}
      </div>

      {/* Content */}
      {entry.is_binary ? (
        <div className="diff-viewer__binary">
          <span>📦</span>
          <span>Binary file changed</span>
        </div>
      ) : entry.status === 'unchanged' ? (
        <div className="diff-viewer__binary">
          <span>✅</span>
          <span>File is unchanged</span>
        </div>
      ) : !entry.diff_text ? (
        <div className="diff-viewer__binary">
          <span>📄</span>
          <span>No diff available</span>
        </div>
      ) : viewMode === 'unified' ? (
        <UnifiedView parsedLines={parsedLines} language={language} />
      ) : (
        <SideBySideView parsedLines={parsedLines} language={language} />
      )}
    </div>
  );
}
