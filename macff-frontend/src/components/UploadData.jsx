import { useState, useRef } from 'react';
import { motion } from 'framer-motion';
import api from '../api';

const VARIABLE_LABELS = {
  T: 'Temperature (°C)',
  R: 'Rainfall (mm)',
  H: 'Humidity (%)',
  W: 'Wind Speed (km/h)',
  Y: 'Crop Yield Index',
};

export default function UploadData({ onDatasetReady }) {
  const [columns, setColumns] = useState([]);
  const [preview, setPreview] = useState([]);
  const [datasetId, setDatasetId] = useState(null);
  const [fileName, setFileName] = useState('');
  const [rowCount, setRowCount] = useState(0);
  const [mapping, setMapping] = useState({ T: '', R: '', H: '', W: '', Y: '' });
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [dragOver, setDragOver] = useState(false);
  const fileInputRef = useRef();

  const handleFile = async (file) => {
    if (!file || !file.name.endsWith('.csv')) {
      setError('Please select a valid CSV file.');
      return;
    }
    setError('');
    setSuccess('');
    setLoading(true);
    setFileName(file.name);

    const formData = new FormData();
    formData.append('file', file);

    try {
      const res = await api.post('/upload/', formData);
      setDatasetId(res.data.dataset_id);
      setColumns(res.data.columns);
      setPreview(res.data.preview);
      setRowCount(res.data.row_count);
      setSuccess(`✓ File uploaded successfully — ${res.data.row_count} rows, ${res.data.columns.length} columns`);
    } catch (err) {
      setError(err.response?.data?.error || 'Upload failed. Is the Django server running?');
    } finally {
      setLoading(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files[0];
    handleFile(file);
  };

  const handleSaveMapping = async () => {
    const missing = Object.entries(mapping).filter(([, v]) => !v).map(([k]) => k);
    if (missing.length > 0) {
      setError(`Please map all variables. Missing: ${missing.join(', ')}`);
      return;
    }
    setSaving(true);
    setError('');
    try {
      await api.post('/mapping/', { dataset_id: datasetId, mapping });
      setSuccess('✓ Column mapping saved! Redirecting to analysis...');
      setTimeout(() => onDatasetReady(datasetId, fileName, rowCount), 1000);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to save mapping');
    } finally {
      setSaving(false);
    }
  };

  const autoDetect = () => {
    const guesses = {
      T: columns.find(c => /temp/i.test(c)) || '',
      R: columns.find(c => /rain|precip/i.test(c)) || '',
      H: columns.find(c => /humid/i.test(c)) || '',
      W: columns.find(c => /wind/i.test(c)) || '',
      Y: columns.find(c => /yield|crop|index/i.test(c)) || '',
    };
    setMapping(guesses);
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    show: { opacity: 1, y: 0, transition: { type: 'spring', stiffness: 100 } }
  };

  return (
    <motion.div initial="hidden" animate="show" variants={{ show: { transition: { staggerChildren: 0.1 } } }}>
      <div className="page-header">
        <div className="breadcrumb">🌾 MACFF <span>›</span> Upload Data</div>
        <h1>Upload Dataset</h1>
        <p className="subtitle">Upload a CSV file with agro-climatic data. Map columns to the 5 required variables.</p>
      </div>

      {error && <div className="alert alert-error">⚠ {error}</div>}
      {success && <div className="alert alert-success">{success}</div>}

      {/* Drop Zone */}
      <motion.div variants={itemVariants} className="card" style={{ marginBottom: 24 }}>
        <div
          className={`upload-zone ${dragOver ? 'drag-over' : ''}`}
          onDragOver={e => { e.preventDefault(); setDragOver(true); }}
          onDragLeave={() => setDragOver(false)}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
          id="upload-zone"
        >
          <input
            ref={fileInputRef}
            type="file"
            accept=".csv"
            onChange={e => handleFile(e.target.files[0])}
            style={{ display: 'none' }}
            id="csv-file-input"
          />
          {loading ? (
            <div className="loading-state">
              <div className="spinner" />
              <span>Uploading {fileName}...</span>
            </div>
          ) : (
            <>
              <div className="upload-icon">📂</div>
              <h3>{fileName || 'Drop CSV file here or click to browse'}</h3>
              <p style={{ marginTop: 8 }}>
                {fileName ? `${rowCount} rows loaded` : 'Accepts .csv files · Minimum 60 rows recommended'}
              </p>
              {!fileName && (
                <div style={{ marginTop: 20 }}>
                  <span style={{ fontSize: 13, color: 'var(--accent-primary)', border: '1px solid var(--accent-primary)', borderRadius: 20, padding: '8px 24px', fontWeight: 600 }}>
                    Choose File
                  </span>
                </div>
              )}
            </>
          )}
        </div>
      </motion.div>

      {/* Column Mapping */}
      {columns.length > 0 && (
        <motion.div variants={itemVariants} className="card" style={{ marginBottom: 24 }}>
          <div className="card-header">
            <div>
              <div className="card-title">Map Variables</div>
              <div className="card-subtitle">Assign each CSV column to the correct agro-climatic variable</div>
            </div>
            <button className="btn btn-secondary" onClick={autoDetect} id="btn-auto-detect" style={{ fontSize: 12 }}>
              ⚡ Auto-Detect
            </button>
          </div>

          <div className="grid-3" style={{ gap: 16, marginBottom: 24 }}>
            {Object.keys(VARIABLE_LABELS).map(varKey => (
              <div className="form-group" key={varKey} style={{ marginBottom: 0 }}>
                <label className="form-label">
                  <span className={`var-pill ${varKey}`} style={{ marginRight: 6 }}>{varKey}</span>
                  {VARIABLE_LABELS[varKey]}
                </label>
                <select
                  id={`map-select-${varKey}`}
                  className="form-select"
                  value={mapping[varKey]}
                  onChange={e => setMapping(prev => ({ ...prev, [varKey]: e.target.value }))}
                >
                  <option value="">— Select column —</option>
                  {columns.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
            ))}
          </div>

          <button
            className="btn btn-primary"
            onClick={handleSaveMapping}
            disabled={saving}
            id="btn-save-mapping"
          >
            {saving ? 'Saving...' : '✓ Save Mapping & Continue'}
          </button>
        </motion.div>
      )}

      {/* Preview Table */}
      {preview.length > 0 && (
        <motion.div variants={itemVariants} className="card">
          <div className="card-title" style={{ marginBottom: 16 }}>Data Preview (first 10 rows)</div>
          <div className="table-wrapper">
            <table>
              <thead>
                <tr>
                  {columns.map(c => <th key={c}>{c}</th>)}
                </tr>
              </thead>
              <tbody>
                {preview.map((row, i) => (
                  <tr key={i}>
                    {columns.map(c => <td key={c}>{row[c] ?? '—'}</td>)}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </motion.div>
      )}
    </motion.div>
  );
}
