import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import Tilt from 'react-parallax-tilt';
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid,
  ResponsiveContainer, ErrorBar,
} from 'recharts';
import api from '../api';

const VAR_COLORS = { T: '#f87171', R: '#60a5fa', H: '#34d399', W: '#a78bfa', Y: '#fbbf24' };

export default function ConfidencePanel({ datasetId }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [level, setLevel] = useState(0.95);

  const fetchCI = (lvl) => {
    if (!datasetId) return;
    setLoading(true);
    api.get(`/confidence/?dataset_id=${datasetId}&level=${lvl}`)
      .then(res => setData(res.data))
      .catch(err => setError(err.response?.data?.error || 'Failed to load confidence intervals'))
      .finally(() => setLoading(false));
  };

  useEffect(() => { fetchCI(level); }, [datasetId, level]);

  if (!datasetId) return <div className="empty-state"><div className="empty-icon">↔</div><h3>No Dataset</h3><p>Upload data first.</p></div>;
  if (loading) return <div className="loading-state"><div className="spinner" /><span>Computing confidence intervals…</span></div>;
  if (error) return <div className="alert alert-error">⚠ {error}</div>;
  if (!data) return null;

  const intervals = data.intervals || {};
  const vars = Object.keys(intervals);

  // Chart data: horizontal error-bar style
  const chartData = vars.map(v => ({
    name: v,
    mean: intervals[v].mean,
    lower: intervals[v].lower,
    upper: intervals[v].upper,
    margin: intervals[v].margin_of_error,
    errorVal: [intervals[v].mean - intervals[v].lower, intervals[v].upper - intervals[v].mean],
  }));

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    show: { opacity: 1, y: 0, transition: { type: 'spring', stiffness: 100 } }
  };

  return (
    <motion.div initial="hidden" animate="show" variants={{ show: { transition: { staggerChildren: 0.1 } } }}>
      <div className="page-header">
        <div className="breadcrumb">🌾 MACFF <span>›</span> Confidence Intervals</div>
        <h1>Confidence Intervals</h1>
        <p className="subtitle">t-distribution based CIs for all 5 variables — switch confidence level below</p>
      </div>

      {/* Level Selector */}
      <div className="tabs">
        {[0.90, 0.95, 0.99].map(lvl => (
          <button
            key={lvl}
            id={`ci-level-${Math.round(lvl * 100)}`}
            className={`tab-btn ${level === lvl ? 'active' : ''}`}
            onClick={() => setLevel(lvl)}
          >
            {(lvl * 100).toFixed(0)}% CI
          </button>
        ))}
      </div>

      {/* Table */}
      <motion.div variants={itemVariants} className="card" style={{ marginBottom: 28 }}>
        <div className="card-title" style={{ marginBottom: 16 }}>
          {(level * 100).toFixed(0)}% Confidence Intervals
        </div>
        <div className="table-wrapper">
          <table>
            <thead>
              <tr>
                <th>Variable</th>
                <th>Sample Mean</th>
                <th>Lower Bound</th>
                <th>Upper Bound</th>
                <th>Margin of Error</th>
                <th>t-Critical</th>
                <th>n</th>
              </tr>
            </thead>
            <tbody>
              {vars.map(v => (
                <tr key={v}>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <span className={`var-pill ${v}`}>{v}</span>
                      <span style={{ fontSize: 12, color: 'var(--text-secondary)', fontFamily: 'Inter' }}>
                        {intervals[v].label}
                      </span>
                    </div>
                  </td>
                  <td>{intervals[v].mean.toFixed(4)}</td>
                  <td style={{ color: '#60a5fa' }}>{intervals[v].lower.toFixed(4)}</td>
                  <td style={{ color: '#f87171' }}>{intervals[v].upper.toFixed(4)}</td>
                  <td style={{ color: 'var(--accent-amber)' }}>± {intervals[v].margin_of_error.toFixed(4)}</td>
                  <td>{intervals[v].t_critical.toFixed(4)}</td>
                  <td>{intervals[v].n}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </motion.div>

      {/* CI Width Bar Chart */}
      <motion.div variants={itemVariants} className="card" style={{ marginBottom: 28 }}>
        <div className="card-title" style={{ marginBottom: 16 }}>CI Width Comparison (Error Bar Chart)</div>
        <div style={{ height: 280 }}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} layout="vertical" margin={{ top: 10, right: 60, bottom: 10, left: 40 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" horizontal={false} />
              <XAxis type="number" domain={['auto', 'auto']} tick={{ fontSize: 11, fill: '#94a3b8' }} />
              <YAxis type="category" dataKey="name" tick={{ fontSize: 13, fill: '#94a3b8', fontWeight: 600 }} />
              <Tooltip
                contentStyle={{ background: 'var(--bg-secondary)', border: '1px solid var(--border)', borderRadius: 8, fontSize: 12 }}
                formatter={(val, name) => [val?.toFixed(4), name]}
              />
              <Bar dataKey="mean" barSize={14} radius={[0, 4, 4, 0]}
                fill="rgba(255,255,255,0.08)"
                isAnimationActive={false}>
                <ErrorBar dataKey="errorVal" width={8} strokeWidth={2.5}
                  stroke="var(--accent-primary)" direction="x" />
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </motion.div>

      {/* Stat Mini Cards */}
      <div className="stat-cards-grid">
        {vars.map(v => {
          const ci = intervals[v];
          return (
            <Tilt key={v} tiltMaxAngleX={8} tiltMaxAngleY={8} scale={1.02} glareEnable={true} glareMaxOpacity={0.1}>
              <motion.div variants={itemVariants} className="stat-card" style={{ borderLeft: `3px solid ${VAR_COLORS[v]}` }}>
                <div style={{ marginBottom: 10 }}>
                  <span className={`var-pill ${v}`}>{v}</span>
                </div>
                <div className="stat-value" style={{ fontSize: 18 }}>{ci.mean.toFixed(3)}</div>
                <div className="stat-label">Sample Mean</div>
                <div style={{ marginTop: 10, fontSize: 12 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                    <span style={{ color: 'var(--text-muted)' }}>Lower</span>
                    <span style={{ color: '#60a5fa', fontFamily: 'JetBrains Mono' }}>{ci.lower.toFixed(3)}</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: 'var(--text-muted)' }}>Upper</span>
                    <span style={{ color: '#f87171', fontFamily: 'JetBrains Mono' }}>{ci.upper.toFixed(3)}</span>
                  </div>
                </div>
                <div style={{ marginTop: 10, padding: '6px 10px', background: 'rgba(255,255,255,0.03)', borderRadius: 6, fontSize: 11, color: 'var(--accent-amber)', textAlign: 'center' }}>
                  ± {ci.margin_of_error.toFixed(3)} margin
                </div>
              </motion.div>
            </Tilt>
          );
        })}
      </div>
    </motion.div>
  );
}
