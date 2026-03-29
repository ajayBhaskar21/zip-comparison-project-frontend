import { useState, useMemo } from 'react';
import './FileTree.css';

/**
 * Build a nested tree structure from a flat list of entries.
 */
function buildTree(entries) {
  const root = { children: {}, entries: [] };

  for (const entry of entries) {
    const parts = entry.file_path.split('/');
    let current = root;

    for (let i = 0; i < parts.length; i++) {
      const part = parts[i];
      if (i === parts.length - 1 && !entry.is_directory) {
        // It's a file
        if (!current.children[part]) {
          current.children[part] = { name: part, entry, children: {}, isFile: true };
        } else {
          current.children[part].entry = entry;
          current.children[part].isFile = true;
        }
      } else {
        // It's a directory segment
        if (!current.children[part]) {
          const dirEntry = entries.find(
            (e) => e.is_directory && e.file_path === parts.slice(0, i + 1).join('/')
          );
          current.children[part] = {
            name: part,
            entry: dirEntry || null,
            children: {},
            isFile: false,
          };
        }
        current = current.children[part];
      }
    }
  }

  return root;
}

function getStatusClass(status) {
  return `file-tree__item-status--${status}`;
}

function getFileIcon(name, isDirectory, isOpen) {
  if (isDirectory) return isOpen ? '📂' : '📁';
  const ext = name.split('.').pop()?.toLowerCase();
  const iconMap = {
    js: '📜', jsx: '⚛️', ts: '📘', tsx: '⚛️',
    py: '🐍', html: '🌐', css: '🎨', json: '📋',
    md: '📝', txt: '📄', yml: '⚙️', yaml: '⚙️',
    xml: '📰', svg: '🖼️', png: '🖼️', jpg: '🖼️',
    gif: '🖼️', ico: '🖼️',
    gitignore: '🔧', env: '🔒', lock: '🔒',
  };
  return iconMap[ext] || '📄';
}

function TreeNode({ node, depth, selectedPath, onSelect, filter, expandedSet, toggleExpanded }) {
  const children = Object.values(node.children);

  // Sort: directories first, then files, alphabetical
  children.sort((a, b) => {
    if (a.isFile !== b.isFile) return a.isFile ? 1 : -1;
    return a.name.localeCompare(b.name);
  });

  return children.map((child) => {
    const path = child.entry?.file_path || child.name;
    const status = child.entry?.status || 'unchanged';

    // Apply filter
    if (filter && filter !== 'all') {
      if (child.isFile && status !== filter) return null;
      if (!child.isFile) {
        // Show directory only if it has matching children
        const hasMatching = hasMatchingChildren(child, filter);
        if (!hasMatching) return null;
      }
    }

    if (child.isFile) {
      return (
        <div
          key={path}
          className={`file-tree__item ${selectedPath === path ? 'file-tree__item--selected' : ''}`}
          style={{ '--depth': depth }}
          onClick={() => onSelect(child.entry)}
          title={path}
        >
          <span className="file-tree__item-icon">{getFileIcon(child.name, false)}</span>
          <span className="file-tree__item-name">{child.name}</span>
          <span className={`file-tree__item-status ${getStatusClass(status)}`}></span>
        </div>
      );
    }

    // Directory
    const isOpen = expandedSet.has(path);
    return (
      <div key={path}>
        <div
          className={`file-tree__item file-tree__item--directory`}
          style={{ '--depth': depth }}
          onClick={() => toggleExpanded(path)}
          title={path}
        >
          <span className={`file-tree__toggle ${isOpen ? 'file-tree__toggle--open' : ''}`}>▶</span>
          <span className="file-tree__item-icon">{getFileIcon(child.name, true, isOpen)}</span>
          <span className="file-tree__item-name">{child.name}</span>
          <span className={`file-tree__item-status ${getStatusClass(status)}`}></span>
        </div>
        {isOpen && (
          <TreeNode
            node={child}
            depth={depth + 1}
            selectedPath={selectedPath}
            onSelect={onSelect}
            filter={filter}
            expandedSet={expandedSet}
            toggleExpanded={toggleExpanded}
          />
        )}
      </div>
    );
  });
}

function hasMatchingChildren(node, filter) {
  const children = Object.values(node.children);
  for (const child of children) {
    if (child.isFile && child.entry?.status === filter) return true;
    if (!child.isFile && hasMatchingChildren(child, filter)) return true;
  }
  return false;
}

export default function FileTree({ entries, selectedPath, onSelect, summary }) {
  const [filter, setFilter] = useState('all');
  const [expandedSet, setExpandedSet] = useState(() => {
    // Auto-expand all directories initially
    const set = new Set();
    entries.filter((e) => e.is_directory).forEach((e) => set.add(e.file_path));
    return set;
  });

  const tree = useMemo(() => buildTree(entries), [entries]);

  const toggleExpanded = (path) => {
    setExpandedSet((prev) => {
      const next = new Set(prev);
      if (next.has(path)) next.delete(path);
      else next.add(path);
      return next;
    });
  };

  const filters = [
    { key: 'all', label: 'All', count: summary.total_files },
    { key: 'modified', label: 'Modified', count: summary.modified },
    { key: 'added', label: 'Added', count: summary.added },
    { key: 'deleted', label: 'Deleted', count: summary.deleted },
  ];

  return (
    <div className="file-tree">
      <div className="file-tree__header">
        <span>📁</span>
        <span>Files</span>
      </div>

      <div className="file-tree__filter">
        {filters.map((f) => (
          <button
            key={f.key}
            className={`file-tree__filter-btn ${filter === f.key ? 'file-tree__filter-btn--active' : ''}`}
            onClick={() => setFilter(f.key)}
          >
            {f.label}
            <span className="file-tree__count">{f.count}</span>
          </button>
        ))}
      </div>

      <div className="file-tree__list">
        <TreeNode
          node={tree}
          depth={0}
          selectedPath={selectedPath}
          onSelect={onSelect}
          filter={filter === 'all' ? null : filter}
          expandedSet={expandedSet}
          toggleExpanded={toggleExpanded}
        />
      </div>
    </div>
  );
}
