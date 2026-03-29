import { useState, useRef, useCallback } from 'react';
import './UploadZone.css';

function SingleZone({ label, sublabel, icon, file, onFileSelect, onRemove }) {
  const inputRef = useRef(null);
  const [dragover, setDragover] = useState(false);

  const handleDrop = useCallback((e) => {
    e.preventDefault();
    setDragover(false);
    const droppedFile = e.dataTransfer.files[0];
    if (droppedFile && droppedFile.name.toLowerCase().endsWith('.zip')) {
      onFileSelect(droppedFile);
    }
  }, [onFileSelect]);

  const handleDragOver = useCallback((e) => {
    e.preventDefault();
    setDragover(true);
  }, []);

  const handleDragLeave = useCallback(() => {
    setDragover(false);
  }, []);

  const handleClick = () => {
    inputRef.current?.click();
  };

  const handleChange = (e) => {
    const selected = e.target.files[0];
    if (selected) onFileSelect(selected);
    e.target.value = '';
  };

  const zoneClasses = [
    'upload-zone',
    dragover && 'upload-zone--dragover',
    file && 'upload-zone--has-file',
  ].filter(Boolean).join(' ');

  return (
    <div
      className={zoneClasses}
      onDrop={handleDrop}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onClick={handleClick}
    >
      <input
        ref={inputRef}
        type="file"
        accept=".zip"
        onChange={handleChange}
      />
      <div className="upload-zone__icon">{icon}</div>
      <div className="upload-zone__label">{label}</div>
      <div className="upload-zone__sublabel">
        {file ? '' : sublabel}
      </div>
      {file && (
        <div className="upload-zone__filename">
          <span className="upload-zone__filename-icon">📦</span>
          <span>{file.name}</span>
          <button
            className="upload-zone__remove"
            onClick={(e) => { e.stopPropagation(); onRemove(); }}
            title="Remove file"
          >
            ✕
          </button>
        </div>
      )}
    </div>
  );
}

export default function UploadZone({ onCompare, loading }) {
  const [originalFile, setOriginalFile] = useState(null);
  const [modifiedFile, setModifiedFile] = useState(null);
  const [error, setError] = useState('');

  const handleCompare = async () => {
    if (!originalFile || !modifiedFile) return;
    setError('');
    try {
      await onCompare(originalFile, modifiedFile);
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="animate-fade-in">
      <div className="upload-zone-container">
        <SingleZone
          label="Original"
          sublabel="Drop your original .zip file here or click to browse"
          icon="📁"
          file={originalFile}
          onFileSelect={(f) => { setOriginalFile(f); setError(''); }}
          onRemove={() => setOriginalFile(null)}
        />
        <SingleZone
          label="Modified"
          sublabel="Drop your modified .zip file here or click to browse"
          icon="📂"
          file={modifiedFile}
          onFileSelect={(f) => { setModifiedFile(f); setError(''); }}
          onRemove={() => setModifiedFile(null)}
        />
      </div>

      <div className="upload-actions">
        <button
          className="upload-actions__btn"
          disabled={!originalFile || !modifiedFile || loading}
          onClick={handleCompare}
        >
          {loading ? (
            <>
              <span className="spinner"></span>
              Comparing…
            </>
          ) : (
            <>🔍 Compare Files</>
          )}
        </button>
        {error && <div className="upload-actions__error">{error}</div>}
      </div>
    </div>
  );
}
