import { useState, useEffect } from 'react';
import { getComparisons, getComparison, deleteComparison } from '../../api';
import './HistoryList.css';

function timeAgo(dateString) {
  const date = new Date(dateString);
  const seconds = Math.floor((Date.now() - date.getTime()) / 1000);
  if (seconds < 60) return 'just now';
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}d ago`;
  return date.toLocaleDateString();
}

export default function HistoryList({ onSelect }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadHistory = async () => {
    try {
      const data = await getComparisons();
      setItems(data);
    } catch {
      // silently fail
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadHistory();
  }, []);

  const handleDelete = async (e, id) => {
    e.stopPropagation();
    try {
      await deleteComparison(id);
      setItems((prev) => prev.filter((item) => item.id !== id));
    } catch {
      // silently fail
    }
  };

  const handleSelect = async (id) => {
    try {
      const data = await getComparison(id);
      onSelect(data);
    } catch {
      // silently fail
    }
  };

  if (loading) {
    return (
      <div className="history-list">
        <div className="history-list__empty">
          <div className="spinner spinner--large" style={{ margin: '0 auto' }}></div>
        </div>
      </div>
    );
  }

  return (
    <div className="history-list">
      <h2 className="history-list__title">
        <span>🕐</span> Recent Comparisons
      </h2>

      {items.length === 0 ? (
        <div className="history-list__empty">
          No comparisons yet. Upload two ZIP files to get started!
        </div>
      ) : (
        <div className="history-list__items">
          {items.map((item) => (
            <div
              key={item.id}
              className="history-list__item"
              onClick={() => handleSelect(item.id)}
            >
              <div className="history-list__item-icon">📊</div>
              <div className="history-list__item-info">
                <div className="history-list__item-files">
                  <span>{item.original_filename}</span>
                  <span className="history-list__item-arrow">→</span>
                  <span>{item.modified_filename}</span>
                </div>
                <div className="history-list__item-meta">
                  <span className="history-list__item-stat history-list__item-stat--added">
                    +{item.summary.added}
                  </span>
                  <span className="history-list__item-stat history-list__item-stat--deleted">
                    −{item.summary.deleted}
                  </span>
                  <span className="history-list__item-stat history-list__item-stat--modified">
                    ~{item.summary.modified}
                  </span>
                  <span className="history-list__item-time">
                    {timeAgo(item.created_at)}
                  </span>
                </div>
              </div>
              <button
                className="history-list__item-delete"
                onClick={(e) => handleDelete(e, item.id)}
                title="Delete comparison"
              >
                🗑️ Delete
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
