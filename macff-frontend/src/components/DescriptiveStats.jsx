import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import Tilt from 'react-parallax-tilt';
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  CartesianGrid, ComposedChart
} from 'recharts';
import api from '../api';

const VAR_COLORS = { T: '#f87171', R: '#60a5fa', H: '#34d399', W: '#a78bfa', Y: '#fbbf24' };
const VAR_LABELS = { T: 'Temperature (°C)', R: 'Rainfall (mm)', H: 'Humidity (%)', W: 'Wind Speed (km/h)', Y: 'Crop Yield Index' };

const STAT_ROWS = [
  { key: 'n', label: 'Count (n)' },
  { key: 'mean', label: 'Mean' },
  { key: 'median', label: 'Median' },
  { key: 'mode', label: 'Mode' },
  { key: 'std', label: 'Std Deviation' },
  { key: 'variance', label: 'Variance' },
  { key: 'min', label: 'Minimum' },
  { key: 'max', label: 'Maximum' },
  { key: 'range', label: 'Range' },
  { key: 'q1', label: 'Q1 (25th pct)' },
  { key: 'q3', label: 'Q3 (75th pct)' },
  { key: 'iqr', label: 'IQR' },
  { key: 'skewness', label: 'Skewness' },
  { key: 'kurtosis', label: 'Kurtosis' },
  { key: 'cv', label: 'Coeff. of Variation (%)' },
];

function CustomTooltip({ active, payload }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="custom-tooltip">
      <div style={{ fontWeight: 600, marginBottom: 4 }}>{payload[0]?.payload?.x?.toFixed(2)}</div>
      <div style={{ color: 'var(--text-secondary)' }}>Count: <strong>{payload[0]?.value}</strong></div>
    </div>
  );
}

export default function DescriptiveStats({ datasetId }) {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [activeVar, setActiveVar] = useState('T');

  useEffect(() => {
    if (!datasetId) return;
    setLoading(true);
    api.get(`/descriptive/?dataset_id=${datasetId}`)
      .then(res => setStats(res.data))
      .catch(err => setError(err.response?.data?.error || 'Failed to load statistics'))
      .finally(() => setLoading(false));
  }, [datasetId]);

  if (!datasetId) return (
    <div className="empty-state">
      <div className="empty-icon">📊</div>
      <h3>No Dataset Loaded</h3>
      <p>Upload a CSV file first to view descriptive statistics.</p>
    </div>
  );

  if (loading) return <div className="loading-state"><div className="spinner" /><span>Computing statistics…</span></div>;
  if (error) return <div className="alert alert-error">⚠ {error}</div>;
  if (!stats) return null;

  const vars = Object.keys(stats);

  // Build histogram data for active var
  const varData = stats[activeVar];
  const histData = varData?.raw_data
    ? (() => {
      const vals = varData.raw_data;
      const bins = 15;
      const min = Math.min(...vals), max = Math.max(...vals);
      const binW = (max - min) / bins;
      const counts = Array(bins).fill(0);
      vals.forEach(v => {
        const idx = Math.min(Math.floor((v - min) / binW), bins - 1);
        counts[idx]++;
      });
      return counts.map((c, i) => ({ x: +(min + (i + 0.5) * binW).toFixed(2), count: c }));
    })()
    : [];

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    show: { opacity: 1, y: 0, transition: { type: 'spring', stiffness: 100 } }
  };

  return (
    <motion.div initial="hidden" animate="show" variants={{ show: { transition: { staggerChildren: 0.1 } } }}>
      <div className="page-header">
        <div className="breadcrumb">🌾 MACFF <span>›</span> Descriptive Statistics</div>
        <h1>Descriptive Statistics</h1>
        <p className="subtitle">13 core statistical measures per variable (+ range & CV) for all 5 agro-climatic variables</p>
      </div>

      {/* Summary Table */}
      <motion.div variants={itemVariants} className="card" style={{ marginBottom: 28 }}>
        <div className="card-title" style={{ marginBottom: 16 }}>Statistical Summary Table</div>
        <div className="table-wrapper">
          <table>
            <thead>
              <tr>
                <th>Measure</th>
                {vars.map(v => (
                  <th key={v}>
                    <span className={`var-pill ${v}`}>{v}</span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {STAT_ROWS.map(row => (
                <tr key={row.key}>
                  <td style={{ color: 'var(--text-secondary)', fontFamily: 'Inter', fontWeight: 500 }}>{row.label}</td>
                  {vars.map(v => {
                    const val = stats[v]?.[row.key];
                    let cellStyle = {};
                    if (row.key === 'skewness') {
                      cellStyle.color = Math.abs(val) > 1 ? '#f87171' : '#34d399';
                    }
                    return (
                      <td key={v} style={cellStyle}>
                        {typeof val === 'number' ? val.toLocaleString(undefined, { maximumFractionDigits: 4 }) : val ?? '—'}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </motion.div>

      {/* Histogram */}
      <motion.div variants={itemVariants} className="card" style={{ marginBottom: 28 }}>
        <div className="card-header">
          <div className="card-title">Histogram</div>
          <div className="tabs" style={{ marginBottom: 0 }}>
            {vars.map(v => (
              <button key={v} className={`tab-btn ${activeVar === v ? 'active' : ''}`} onClick={() => setActiveVar(v)} id={`hist-tab-${v}`}>
                {v}
              </button>
            ))}
          </div>
        </div>
        <div style={{ height: 280 }}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={histData} margin={{ top: 10, right: 20, bottom: 20, left: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
              <XAxis dataKey="x" tick={{ fontSize: 11, fill: '#94a3b8' }} label={{ value: VAR_LABELS[activeVar], position: 'insideBottom', offset: -10, fill: '#94a3b8', fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11, fill: '#94a3b8' }} />
              <Tooltip content={<CustomTooltip />} />
              <Bar dataKey="count" fill={VAR_COLORS[activeVar]} radius={[4, 4, 0, 0]} opacity={0.85} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </motion.div>

      {/* Stat Cards */}
      <div className="stat-cards-grid">
        {vars.map(v => (
          <Tilt key={v} tiltMaxAngleX={8} tiltMaxAngleY={8} scale={1.02} glareEnable={true} glareMaxOpacity={0.1}>
            <motion.div variants={itemVariants} className="stat-card" style={{ borderTop: `3px solid ${VAR_COLORS[v]}` }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
                <span className={`var-pill ${v}`}>{v}</span>
                <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>{VAR_LABELS[v]}</span>
              </div>
              <div className="stat-value">{stats[v]?.mean?.toFixed(2) ?? '—'}</div>
              <div className="stat-label">Mean ± {stats[v]?.std?.toFixed(2)}</div>
              <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 8 }}>
                [{stats[v]?.min?.toFixed(1)} – {stats[v]?.max?.toFixed(1)}]
              </div>
              <div style={{ marginTop: 8 }}>
                <span className={`badge ${Math.abs(stats[v]?.skewness) < 0.5 ? 'badge-success' : 'badge-warning'}`}>
                  Skew: {stats[v]?.skewness?.toFixed(2)}
                </span>
              </div>
            </motion.div>
          </Tilt>
        ))}
      </div>
    </motion.div>
  );
}

