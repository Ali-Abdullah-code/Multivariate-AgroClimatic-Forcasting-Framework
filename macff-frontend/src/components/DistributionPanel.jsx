import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  ComposedChart, Line, Bar, XAxis, YAxis, Tooltip,
  CartesianGrid, ResponsiveContainer, Area, Scatter
} from 'recharts';
import api from '../api';

const VAR_INFO = {
  T: { label: 'Temperature (°C)', dist: 'Normal', color: '#f87171', icon: '🌡️' },
  R: { label: 'Rainfall (mm)', dist: 'Gamma', color: '#60a5fa', icon: '🌧️' },
  H: { label: 'Humidity (%)', dist: 'Beta', color: '#34d399', icon: '💧' },
  W: { label: 'Wind Speed (km/h)', dist: 'Weibull', color: '#a78bfa', icon: '💨' },
  Y: { label: 'Crop Yield Index', dist: 'KDE', color: '#fbbf24', icon: '🌾' },
};

function ProbabilityCalculator({ varKey, distData, datasetId }) {
  const [calcType, setCalcType] = useState('less');
  const [valA, setValA] = useState('');
  const [valB, setValB] = useState('');
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);

  const calculate = async () => {
    setLoading(true);
    setResult(null);
    try {
      const res = await api.post('/probability/', {
        dataset_id: datasetId,
        variable: varKey,
        params: distData?.params || {},
        calc_type: calcType,
        a: valA !== '' ? parseFloat(valA) : null,
        b: valB !== '' ? parseFloat(valB) : null,
      });
      setResult(res.data.probability);
    } catch {
      setResult('Error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid var(--border)', borderRadius: 'var(--radius-md)', padding: 20, marginTop: 20 }}>
      <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 14, color: 'var(--text-primary)' }}>
        🧮 Probability Calculator
      </div>
      <div style={{ display: 'flex', gap: 8, marginBottom: 14, flexWrap: 'wrap' }}>
        {[['less', 'P(X < a)'], ['greater', 'P(X > a)'], ['between', 'P(a < X < b)']].map(([type, label]) => (
          <button key={type} id={`prob-btn-${varKey}-${type}`} className={`conf-btn ${calcType === type ? 'active' : ''}`} onClick={() => setCalcType(type)}>
            {label}
          </button>
        ))}
      </div>
      <div style={{ display: 'flex', gap: 12, alignItems: 'flex-end', flexWrap: 'wrap' }}>
        <div className="form-group" style={{ marginBottom: 0, minWidth: 120 }}>
          <label className="form-label">Value a</label>
          <input id={`prob-input-a-${varKey}`} type="number" className="form-input" value={valA} onChange={e => setValA(e.target.value)} placeholder="e.g. 25" />
        </div>
        {calcType === 'between' && (
          <div className="form-group" style={{ marginBottom: 0, minWidth: 120 }}>
            <label className="form-label">Value b</label>
            <input id={`prob-input-b-${varKey}`} type="number" className="form-input" value={valB} onChange={e => setValB(e.target.value)} placeholder="e.g. 35" />
          </div>
        )}
        <button className="btn btn-primary" onClick={calculate} disabled={loading || !valA} id={`btn-calc-prob-${varKey}`}>
          {loading ? '…' : 'Calculate'}
        </button>
      </div>
      {result !== null && (
        <div style={{ marginTop: 16, padding: '12px 16px', background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(0,212,170,0.2)', borderRadius: 'var(--radius-sm)' }}>
          <span style={{ color: 'var(--text-secondary)', fontSize: 13 }}>Probability = </span>
          <span style={{ color: 'var(--accent-primary)', fontSize: 20, fontWeight: 700, fontFamily: 'JetBrains Mono' }}>
            {typeof result === 'number' ? result.toFixed(6) : result}
          </span>
          {typeof result === 'number' && (
            <span style={{ color: 'var(--text-muted)', fontSize: 12, marginLeft: 8 }}>
              ({(result * 100).toFixed(2)}%)
            </span>
          )}
        </div>
      )}
    </div>
  );
}

function DistributionCard({ varKey, distData, datasetId }) {
  const info = VAR_INFO[varKey];
  if (!distData || distData.error) return (
    <div className="alert alert-error">Failed to fit {varKey}: {distData?.error}</div>
  );

  // Build combined PDF + histogram chart data
  const histData = distData.hist || [];
  const pdfX = distData.x || [];
  const pdfY = distData.pdf || [];

  // Normalize PDF to histogram scale
  const maxCount = Math.max(...histData.map(h => h.count), 1);
  const maxPdf = Math.max(...pdfY, 1);
  const scale = maxCount / maxPdf;

  const chartData = pdfX.map((x, i) => ({ x: +x.toFixed(3), pdf: +(pdfY[i] * scale).toFixed(4) }));
  const histChartData = histData.map(h => ({ x: h.x, count: h.count }));

  // CDF data
  const cdfData = pdfX.map((x, i) => ({ x: +x.toFixed(3), cdf: +(distData.cdf?.[i] ?? 0).toFixed(4) }));

  const [showCDF, setShowCDF] = useState(false);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ type: 'spring', stiffness: 100 }}
      className="card fade-in"
    >
      <div className="card-header">
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 6 }}>
            <span style={{ fontSize: 24 }}>{info.icon}</span>
            <span className={`var-pill ${varKey}`}>{varKey}</span>
            <span style={{ fontSize: 14, fontWeight: 700, color: 'var(--text-primary)' }}>{info.label}</span>
          </div>
          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
            <span className="badge badge-info">Distribution: {distData.distribution}</span>
            {Object.entries(distData.params || {}).map(([k, v]) => (
              <span key={k} className="badge badge-success">{k} = {typeof v === 'number' ? v.toFixed(4) : v}</span>
            ))}
          </div>
        </div>
        <div className="tabs" style={{ marginBottom: 0 }}>
          <button className={`tab-btn ${!showCDF ? 'active' : ''}`} onClick={() => setShowCDF(false)} id={`pdf-tab-${varKey}`}>PDF</button>
          <button className={`tab-btn ${showCDF ? 'active' : ''}`} onClick={() => setShowCDF(true)} id={`cdf-tab-${varKey}`}>CDF</button>
        </div>
      </div>

      {!showCDF ? (
        <div style={{ height: 260 }}>
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart margin={{ top: 10, right: 20, bottom: 20, left: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
              <XAxis dataKey="x" type="number" domain={['auto', 'auto']} tick={{ fontSize: 10, fill: '#94a3b8' }} />
              <YAxis tick={{ fontSize: 10, fill: '#94a3b8' }} />
              <Tooltip formatter={(v, n) => [+v.toFixed(4), n]} contentStyle={{ background: 'var(--bg-secondary)', border: '1px solid var(--border)', borderRadius: 8, fontSize: 12 }} />
              <Bar data={histChartData} dataKey="count" fill={info.color} opacity={0.3} radius={[2, 2, 0, 0]} isAnimationActive={false} />
              <Line data={chartData} dataKey="pdf" stroke={info.color} strokeWidth={2.5} dot={false} type="monotone" name="PDF (fitted)" isAnimationActive={false} />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      ) : (
        <div style={{ height: 260 }}>
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={cdfData} margin={{ top: 10, right: 20, bottom: 20, left: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
              <XAxis dataKey="x" tick={{ fontSize: 10, fill: '#94a3b8' }} />
              <YAxis domain={[0, 1]} tick={{ fontSize: 10, fill: '#94a3b8' }} />
              <Tooltip contentStyle={{ background: 'var(--bg-secondary)', border: '1px solid var(--border)', borderRadius: 8, fontSize: 12 }} />
              <Area dataKey="cdf" stroke={info.color} fill={`${info.color}20`} strokeWidth={2} dot={false} type="monotone" name="CDF" isAnimationActive={false} />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Extra stats */}
      <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', marginTop: 12 }}>
        {distData.p_drought !== undefined && (
          <span className="badge badge-warning">P(drought &lt;20mm) = {(distData.p_drought * 100).toFixed(1)}%</span>
        )}
        {distData.p_excess_rain !== undefined && (
          <span className="badge badge-danger">P(excess &gt;200mm) = {(distData.p_excess_rain * 100).toFixed(1)}%</span>
        )}
        {distData.p_high_humidity !== undefined && (
          <span className="badge badge-danger">P(H&gt;80%) = {(distData.p_high_humidity * 100).toFixed(1)}%</span>
        )}
        {distData.p_low_humidity !== undefined && (
          <span className="badge badge-warning">P(H&lt;40%) = {(distData.p_low_humidity * 100).toFixed(1)}%</span>
        )}
        {distData.p_extreme_wind !== undefined && (
          <span className="badge badge-danger">P(W&gt;50km/h) = {(distData.p_extreme_wind * 100).toFixed(1)}%</span>
        )}
        {distData.is_normal !== undefined && (
          <span className={`badge ${distData.is_normal ? 'badge-success' : 'badge-warning'}`}>
            Shapiro p={distData.shapiro_p} ({distData.is_normal ? 'Normal ✓' : 'Non-normal'})
          </span>
        )}
      </div>

      <ProbabilityCalculator varKey={varKey} distData={distData} datasetId={datasetId} />
    </motion.div>
  );
}

export default function DistributionPanel({ datasetId }) {
  const [dists, setDists] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [activeVar, setActiveVar] = useState('T');

  useEffect(() => {
    if (!datasetId) return;
    setLoading(true);
    api.get(`/distributions/?dataset_id=${datasetId}`)
      .then(res => setDists(res.data))
      .catch(err => setError(err.response?.data?.error || 'Failed to load distributions'))
      .finally(() => setLoading(false));
  }, [datasetId]);

  if (!datasetId) return <div className="empty-state"><div className="empty-icon">∿</div><h3>No Dataset</h3><p>Upload data first.</p></div>;
  if (loading) return <div className="loading-state"><div className="spinner" /><span>Fitting distributions…</span></div>;
  if (error) return <div className="alert alert-error">⚠ {error}</div>;
  if (!dists) return null;

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ staggerChildren: 0.1 }}>
      <div className="page-header">
        <div className="breadcrumb">🌾 MACFF <span>›</span> Probability Distributions</div>
        <h1>Probability Distributions</h1>
        <p className="subtitle">Fitted distributions with PDF, CDF curves and an interactive probability calculator</p>
      </div>

      <div className="tabs">
        {Object.keys(VAR_INFO).map(v => (
          <button key={v} id={`dist-tab-${v}`} className={`tab-btn ${activeVar === v ? 'active' : ''}`} onClick={() => setActiveVar(v)}>
            {VAR_INFO[v].icon} {v}
          </button>
        ))}
      </div>

      {dists[activeVar] && (
        <DistributionCard varKey={activeVar} distData={dists[activeVar]} datasetId={datasetId} />
      )}
    </motion.div>
  );
}
