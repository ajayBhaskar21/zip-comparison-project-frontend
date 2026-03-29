import './ComparisonHeader.css';

export default function ComparisonHeader({ comparison, onBack }) {
  const { original_filename, modified_filename, summary } = comparison;

  return (
    <div className="comparison-header">
      <button className="comparison-header__back" onClick={onBack}>
        ← Back
      </button>

      <div className="comparison-header__files">
        <span className="comparison-header__filename" title={original_filename}>
          {original_filename}
        </span>
        <span className="comparison-header__arrow">⟷</span>
        <span className="comparison-header__filename" title={modified_filename}>
          {modified_filename}
        </span>
      </div>

      <div className="comparison-header__stats">
        <div className="comparison-header__stat comparison-header__stat--added">
          <span className="comparison-header__stat-num">{summary.added}</span>
          <span className="comparison-header__stat-label">Added</span>
        </div>
        <div className="comparison-header__stat comparison-header__stat--deleted">
          <span className="comparison-header__stat-num">{summary.deleted}</span>
          <span className="comparison-header__stat-label">Deleted</span>
        </div>
        <div className="comparison-header__stat comparison-header__stat--modified">
          <span className="comparison-header__stat-num">{summary.modified}</span>
          <span className="comparison-header__stat-label">Modified</span>
        </div>
        <div className="comparison-header__stat comparison-header__stat--unchanged">
          <span className="comparison-header__stat-num">{summary.unchanged}</span>
          <span className="comparison-header__stat-label">Unchanged</span>
        </div>
      </div>
    </div>
  );
}
