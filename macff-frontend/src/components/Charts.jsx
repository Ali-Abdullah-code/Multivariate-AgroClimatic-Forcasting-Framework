import { useState, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import {
  LineChart, Line, XAxis, YAxis, Tooltip,
  CartesianGrid, ResponsiveContainer, Legend,
} from 'recharts';
import api from '../api';

const VAR_INFO = {
  T: { label: 'Temperature (°C)', color: '#f87171', icon: '🌡️' },
  R: { label: 'Rainfall (mm)', color: '#60a5fa', icon: '🌧️' },
  H: { label: 'Humidity (%)', color: '#34d399', icon: '💧' },
  W: { label: 'Wind Speed (km/h)', color: '#a78bfa', icon: '💨' },
  Y: { label: 'Crop Yield Index', color: '#fbbf24', icon: '🌾' },
};

// ─── SVG Box Plot ────────────────────────────────────────────────────────────
function BoxPlotChart({ boxData }) {
  const vars = Object.keys(boxData);
  const wrapRef = useRef();
  const [svgW, setSvgW] = useState(700);
  const SVG_H = 340;
  const pad = { top: 30, right: 24, bottom: 60, left: 52 };

  useEffect(() => {
    const update = () => wrapRef.current && setSvgW(wrapRef.current.clientWidth);
    update();
    window.addEventListener('resize', update);
    return () => window.removeEventListener('resize', update);
  }, []);

  const plotW = svgW - pad.left - pad.right;
  const plotH = SVG_H - pad.top - pad.bottom;
  const colW = plotW / vars.length;
  const boxW = Math.min(colW * 0.42, 56);

  // global y range across all vars
  let yMin = Infinity, yMax = -Infinity;
  vars.forEach(v => {
    yMin = Math.min(yMin, boxData[v].whisker_low, ...boxData[v].outliers);
    yMax = Math.max(yMax, boxData[v].whisker_high, ...boxData[v].outliers);
  });
  const yPad = (yMax - yMin) * 0.1 || 1;
  yMin -= yPad; yMax += yPad;

  const toY = val => pad.top + plotH - ((val - yMin) / (yMax - yMin)) * plotH;

  const ticks = Array.from({ length: 6 }, (_, i) =>
    yMin + ((yMax - yMin) * i) / 5);

  return (
    <div ref={wrapRef} style={{ width: '100%' }}>
      <svg width={svgW} height={SVG_H} style={{ overflow: 'visible' }}>
        {/* Grid + Y ticks */}
        {ticks.map((t, i) => (
          <g key={i}>
            <line x1={pad.left} x2={pad.left + plotW} y1={toY(t)} y2={toY(t)}
              stroke="rgba(255,255,255,0.05)" strokeWidth={1} />
            <text x={pad.left - 6} y={toY(t) + 4} textAnchor="end"
              fontSize={10} fill="#64748b">{t.toFixed(1)}</text>
          </g>
        ))}
        <line x1={pad.left} x2={pad.left} y1={pad.top} y2={pad.top + plotH}
          stroke="rgba(255,255,255,0.08)" />

        {vars.map((v, i) => {
          const { whisker_low, q1, median, mean, q3, whisker_high, outliers } = boxData[v];
          const col = VAR_INFO[v].color;
          const cx = pad.left + colW * i + colW / 2;
          const bx = cx - boxW / 2;
          const capW = boxW * 0.35;
          return (
            <g key={v}>
              {/* Whisker line */}
              <line x1={cx} x2={cx} y1={toY(whisker_high)} y2={toY(whisker_low)}
                stroke={col} strokeWidth={1.5} opacity={0.55} strokeDasharray="4 3" />
              {/* Whisker caps */}
              <line x1={cx - capW} x2={cx + capW} y1={toY(whisker_low)} y2={toY(whisker_low)}
                stroke={col} strokeWidth={2} />
              <line x1={cx - capW} x2={cx + capW} y1={toY(whisker_high)} y2={toY(whisker_high)}
                stroke={col} strokeWidth={2} />
              {/* IQR box */}
              <rect x={bx} y={Math.min(toY(q1), toY(q3))}
                width={boxW} height={Math.abs(toY(q1) - toY(q3))}
                fill={`${col}20`} stroke={col} strokeWidth={2} rx={5} />
              {/* Median */}
              <line x1={bx} x2={bx + boxW} y1={toY(median)} y2={toY(median)}
                stroke={col} strokeWidth={3} />
              {/* Mean diamond */}
              <polygon
                points={`${cx},${toY(mean) - 5} ${cx + 5},${toY(mean)} ${cx},${toY(mean) + 5} ${cx - 5},${toY(mean)}`}
                fill={col} opacity={0.9} />
              {/* Outliers */}
              {outliers.map((o, j) => (
                <circle key={j} cx={cx} cy={toY(o)} r={3.5}
                  fill="none" stroke={col} strokeWidth={1.5} opacity={0.7} />
              ))}
              {/* X labels */}
              <text x={cx} y={pad.top + plotH + 22} textAnchor="middle"
                fontSize={13} fill="#e2e8f0" fontWeight={700}>{v}</text>
              <text x={cx} y={pad.top + plotH + 40} textAnchor="middle"
                fontSize={11} fill="#64748b">{VAR_INFO[v].icon}</text>
            </g>
          );
        })}
      </svg>

      {/* Legend */}
      <div style={{ display: 'flex', gap: 20, justifyContent: 'center', marginTop: 4, flexWrap: 'wrap' }}>
        {[
          { label: '— Median', style: { fontWeight: 700 } },
          { label: '◆ Mean' },
          { label: '○ Outlier' },
          { label: '□ IQR box (Q1–Q3)' },
          { label: '╎ Whiskers (±1.5×IQR)' },
        ].map(l => (
          <span key={l.label} style={{ fontSize: 11, color: '#64748b', ...l.style }}>{l.label}</span>
        ))}
      </div>
    </div>
  );
}

// ─── Correlation Heatmap ─────────────────────────────────────────────────────
function corrColor(v) {
  if (v >= 0) return `rgba(0,212,170,${0.12 + v * 0.72})`;
  return `rgba(248,113,113,${0.12 + Math.abs(v) * 0.72})`;
}

function CorrelationMatrix({ correlation }) {
  const { variables, matrix } = correlation;
  return (
    <div>
      <div style={{ overflowX: 'auto' }}>
        <table style={{ borderCollapse: 'separate', borderSpacing: 5, margin: '0 auto' }}>
          <thead>
            <tr>
              <th style={{ minWidth: 60 }} />
              {variables.map(v => (
                <th key={v} style={{ textAlign: 'center', paddingBottom: 10 }}>
                  <span className={`var-pill ${v}`}>{v}</span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {variables.map((rowV, ri) => (
              <tr key={rowV}>
                <td style={{ paddingRight: 10, textAlign: 'right' }}>
                  <span className={`var-pill ${rowV}`}>{rowV}</span>
                </td>
                {variables.map((colV, ci) => {
                  const val = matrix[ri][ci];
                  const diag = ri === ci;
                  return (
                    <td key={colV} title={`${rowV} vs ${colV}: r = ${val}`}
                      style={{
                        width: 76, height: 68, background: diag
                          ? 'rgba(255,255,255,0.07)' : corrColor(val),
                        borderRadius: 8, textAlign: 'center', verticalAlign: 'middle',
                        border: diag ? '2px solid rgba(255,255,255,0.15)' : '1px solid rgba(255,255,255,0.04)',
                      }}>
                      <div style={{
                        fontSize: 13, fontWeight: 700, color: '#94a3b8',
                        fontFamily: 'JetBrains Mono, monospace',
                      }}>
                        {val.toFixed(2)}
                      </div>
                      {!diag && (
                        <div style={{ fontSize: 10, color: 'rgba(255,255,255,0.45)', marginTop: 2 }}>
                          {Math.abs(val) > 0.7 ? 'strong' : Math.abs(val) > 0.4 ? 'moderate' : 'weak'}
                        </div>
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Color scale */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 24, justifyContent: 'center' }}>
        <span style={{ fontSize: 11, color: '#94a3b8' }}>−1 (negative)</span>
        <div style={{
          width: 180, height: 10, borderRadius: 5,
          background: 'linear-gradient(to right, rgba(248,113,113,0.85), rgba(255,255,255,0.06), rgba(255,255,255,0.04))',
        }} />
        <span style={{ fontSize: 11, color: '#94a3b8' }}>+1 (positive)</span>
      </div>
    </div>
  );
}

// ─── Custom Tooltip for Time Series ─────────────────────────────────────────
function TsTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="custom-tooltip">
      <div style={{ fontWeight: 600, marginBottom: 6, color: 'var(--text-primary)' }}>{label}</div>
      {payload.map(p => (
        <div key={p.dataKey} style={{ color: p.color, fontSize: 12 }}>
          {p.dataKey}: <strong>{p.value?.toFixed(2)}</strong>
        </div>
      ))}
    </div>
  );
}

// ─── Main Charts Component ───────────────────────────────────────────────────
export default function Charts({ datasetId }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [section, setSection] = useState('timeseries');
  const [activeVars, setActiveVars] = useState({ T: true, R: false, H: false, W: false, Y: true });

  useEffect(() => {
    if (!datasetId) return;
    setLoading(true);
    api.get(`/charts/?dataset_id=${datasetId}`)
      .then(res => setData(res.data))
      .catch(err => setError(err.response?.data?.error || 'Failed to load chart data'))
      .finally(() => setLoading(false));
  }, [datasetId]);

  if (!datasetId) return (
    <div className="empty-state">
      <div className="empty-icon">📈</div>
      <h3>No Dataset</h3>
      <p>Upload data first to view graphical analyses.</p>
    </div>
  );
  if (loading) return <div className="loading-state"><div className="spinner" /><span>Building charts…</span></div>;
  if (error) return <div className="alert alert-error">⚠ {error}</div>;
  if (!data) return null;

  const { time_series, correlation, box_plots } = data;

  // Thin series to max ~80 points for performance
  const maxPts = 80;
  const step = Math.ceil(time_series.length / maxPts);
  const tsData = time_series.filter((_, i) => i % step === 0);

  const toggleVar = v => setActiveVars(prev => ({ ...prev, [v]: !prev[v] }));
  const activeVarKeys = Object.entries(activeVars).filter(([, on]) => on).map(([v]) => v);

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ staggerChildren: 0.1 }}>
      <div className="page-header">
        <div className="breadcrumb">🌾 MACFF <span>›</span> Charts</div>
        <h1>Graphical Analysis</h1>
        <p className="subtitle">Time-series trends, Tukey box plots, and Pearson correlation heatmap</p>
      </div>

      {/* Section tabs */}
      <div className="tabs">
        <button id="chart-tab-ts" className={`tab-btn ${section === 'timeseries' ? 'active' : ''}`}
          onClick={() => setSection('timeseries')}>📈 Time Series</button>
        <button id="chart-tab-box" className={`tab-btn ${section === 'boxplot' ? 'active' : ''}`}
          onClick={() => setSection('boxplot')}>📦 Box Plots</button>
        <button id="chart-tab-corr" className={`tab-btn ${section === 'correlation' ? 'active' : ''}`}
          onClick={() => setSection('correlation')}>🔥 Correlation Matrix</button>
      </div>

      {/* ── TIME SERIES ── */}
      {section === 'timeseries' && (
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ type: 'spring' }} className="card fade-in">
          <div className="card-header">
            <div>
              <div className="card-title">Time-Series Line Chart</div>
              <div className="card-subtitle">Monthly observations — toggle variables to compare</div>
            </div>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              {Object.keys(VAR_INFO).map(v => (
                <button key={v} id={`ts-toggle-${v}`} onClick={() => toggleVar(v)}
                  style={{
                    padding: '4px 14px', borderRadius: 20, fontSize: 12, fontWeight: 600,
                    border: `2px solid ${VAR_INFO[v].color}`,
                    background: activeVars[v] ? VAR_INFO[v].color : 'transparent',
                    color: activeVars[v] ? '#0f172a' : VAR_INFO[v].color,
                    cursor: 'pointer', transition: 'all 0.2s',
                  }}>
                  {v}
                </button>
              ))}
            </div>
          </div>

          {activeVarKeys.length === 0 ? (
            <div style={{ textAlign: 'center', padding: 48, color: 'var(--text-muted)' }}>
              Select at least one variable above
            </div>
          ) : (
            <div style={{ height: 320 }}>
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={tsData} margin={{ top: 10, right: 24, bottom: 20, left: 10 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
                  <XAxis dataKey="label"
                    tick={{ fontSize: 9, fill: '#64748b' }}
                    interval={Math.ceil(tsData.length / 12) - 1} />
                  <YAxis tick={{ fontSize: 10, fill: '#94a3b8' }} />
                  <Tooltip content={<TsTooltip />} />
                  <Legend wrapperStyle={{ fontSize: 12, paddingTop: 12 }} />
                  {activeVarKeys.map(v => (
                    <Line key={v} type="monotone" dataKey={v}
                      stroke={VAR_INFO[v].color} strokeWidth={2}
                      dot={false} name={VAR_INFO[v].label}
                      connectNulls={true} isAnimationActive={false} />
                  ))}
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}

          <div style={{ marginTop: 16, fontSize: 12, color: 'var(--text-muted)' }}>
            ⓘ Variables have different units and scales. Select one at a time for accurate readings, or compare trends across variables.
          </div>
        </motion.div>
      )}

      {/* ── BOX PLOTS ── */}
      {section === 'boxplot' && (
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ type: 'spring' }} className="card fade-in">
          <div className="card-title" style={{ marginBottom: 6 }}>Tukey Box Plots — All 5 Variables</div>
          <div className="card-subtitle" style={{ marginBottom: 24 }}>
            Shows Q1, median, mean (◆), Q3, whiskers (±1.5×IQR), and outliers (○). Different Y-axes per variable are unified here for comparison.
          </div>
          <BoxPlotChart boxData={box_plots} />

          {/* Per-variable quick stats */}
          <div className="stat-cards-grid" style={{ marginTop: 28 }}>
            {Object.entries(box_plots).map(([v, b]) => (
              <div key={v} className="stat-card" style={{ borderLeft: `3px solid ${VAR_INFO[v].color}` }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
                  <span className={`var-pill ${v}`}>{v}</span>
                  <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>{VAR_INFO[v].icon}</span>
                </div>
                {[
                  ['Whisker Low', b.whisker_low],
                  ['Q1', b.q1],
                  ['Median', b.median],
                  ['Mean', b.mean],
                  ['Q3', b.q3],
                  ['Whisker High', b.whisker_high],
                ].map(([lbl, val]) => (
                  <div key={lbl} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 3 }}>
                    <span style={{ color: 'var(--text-muted)' }}>{lbl}</span>
                    <span style={{ color: VAR_INFO[v].color, fontFamily: 'JetBrains Mono, monospace', fontWeight: 600 }}>
                      {val.toFixed(2)}
                    </span>
                  </div>
                ))}
                {b.outliers.length > 0 && (
                  <div style={{ fontSize: 11, color: '#f59e0b', marginTop: 6 }}>
                    {b.outliers.length} outlier{b.outliers.length > 1 ? 's' : ''}
                  </div>
                )}
              </div>
            ))}
          </div>
        </motion.div>
      )}

      {/* ── CORRELATION MATRIX ── */}
      {section === 'correlation' && (
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ type: 'spring' }} className="card fade-in">
          <div className="card-title" style={{ marginBottom: 6 }}>Pearson Correlation Matrix</div>
          <div className="card-subtitle" style={{ marginBottom: 28 }}>
            Pairwise linear correlation coefficients. 🟢 Teal = positive, 🔴 Red = negative, darker = stronger.
          </div>
          <CorrelationMatrix correlation={correlation} />

          {/* Interpretation guide */}
          <div style={{ marginTop: 32, display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(180px,1fr))', gap: 12 }}>
            {correlation.variables.map((v, vi) =>
              correlation.variables.slice(vi + 1).map(v2 => {
                const r = correlation.matrix[vi][correlation.variables.indexOf(v2)];
                const abs = Math.abs(r);
                const strength = abs > 0.7 ? 'strong' : abs > 0.4 ? 'moderate' : abs > 0.2 ? 'weak' : 'negligible';
                const dir = r > 0 ? 'positive' : 'negative';
                return (
                  <div key={`${v}-${v2}`} style={{
                    padding: '10px 14px', background: 'rgba(255,255,255,0.02)',
                    borderRadius: 8, border: '1px solid var(--border)', fontSize: 12,
                  }}>
                    <span className={`var-pill ${v}`} style={{ marginRight: 4 }}>{v}</span>
                    <span style={{ color: 'var(--text-muted)' }}>↔</span>
                    <span className={`var-pill ${v2}`} style={{ margin: '0 4px' }}>{v2}</span>
                    <div style={{ marginTop: 6 }}>
                      <span style={{
                        color: r > 0 ? '#00d4aa' : '#f87171', fontFamily: 'JetBrains Mono, monospace',
                        fontWeight: 700, fontSize: 13,
                      }}>r = {r.toFixed(3)}</span>
                      <span style={{ color: 'var(--text-muted)', marginLeft: 6 }}>{strength} {dir}</span>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </motion.div>
      )}
    </motion.div>
  );
}
