import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  ScatterChart, Scatter, Line, XAxis, YAxis, Tooltip,
  CartesianGrid, ResponsiveContainer, ComposedChart,
  ReferenceLine, BarChart, Bar
} from 'recharts';
import api from '../api';

const PREDICTORS = [
  { key: 'T', label: 'Temperature (°C)', color: '#f87171' },
  { key: 'R', label: 'Rainfall (mm)', color: '#60a5fa' },
  { key: 'H', label: 'Humidity (%)', color: '#34d399' },
  { key: 'W', label: 'Wind Speed (km/h)', color: '#a78bfa' },
];

function SimpleRegressionTab({ datasetId }) {
  const [predictor, setPredictor] = useState('T');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const fetch = (p) => {
    setLoading(true);
    api.get(`/regression/simple/?dataset_id=${datasetId}&predictor=${p}`)
      .then(res => setData(res.data))
      .catch(err => setError(err.response?.data?.error || 'Error'))
      .finally(() => setLoading(false));
  };

  useEffect(() => { if (datasetId) fetch(predictor); }, [datasetId, predictor]);

  const pInfo = PREDICTORS.find(p => p.key === predictor);

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    show: { opacity: 1, y: 0, transition: { type: 'spring' } }
  };

  return (
    <motion.div initial="hidden" animate="show" variants={{ show: { transition: { staggerChildren: 0.1 } } }}>
      <div className="tabs" style={{ marginBottom: 24, flexWrap: 'wrap' }}>
        <span style={{ fontSize: 13, color: 'var(--text-secondary)', alignSelf: 'center', marginLeft: 16 }}>Predictor:</span>
        {PREDICTORS.map(p => (
          <button key={p.key} id={`simple-pred-${p.key}`} className={`tab-btn ${predictor === p.key ? 'active' : ''}`}
            onClick={() => { setPredictor(p.key); setData(null); }}>
            {p.key} — {p.label}
          </button>
        ))}
      </div>

      {loading && <div className="loading-state"><div className="spinner" /><span>Fitting model…</span></div>}
      {error && <div className="alert alert-error">⚠ {error}</div>}

      {data && !loading && (
        <>
          {/* Stats row */}
          <div className="grid-4" style={{ marginBottom: 24 }}>
            {[
              { label: 'R²', value: data.r_squared, suffix: '' },
              { label: 'Adj R²', value: data.adj_r_squared, suffix: '' },
              { label: 'β₀ (intercept)', value: data.b0, suffix: '' },
              { label: `β₁ (${predictor})`, value: data.b1, suffix: '' },
            ].map(s => (
              <div key={s.label} className="stat-card" style={{ borderTop: `2px solid ${pInfo.color}` }}>
                <div className="stat-label" style={{ marginBottom: 6 }}>{s.label}</div>
                <div className="stat-value" style={{ fontSize: 18, color: pInfo.color }}>
                  {typeof s.value === 'number' ? s.value.toFixed(4) : '—'}{s.suffix}
                </div>
              </div>
            ))}
          </div>

          {/* Equation */}
          <motion.div variants={itemVariants} className="equation-box" style={{ marginBottom: 24 }}>{data.equation}</motion.div>

          {/* Scatter + Regression Line */}
          <motion.div variants={itemVariants} className="card" style={{ marginBottom: 20 }}>
            <div className="card-title" style={{ marginBottom: 16 }}>
              Scatter Plot with Regression Line — {pInfo.label} vs Crop Yield Index
            </div>
            <div style={{ height: 300 }}>
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart margin={{ top: 10, right: 20, bottom: 30, left: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
                  <XAxis dataKey="x" type="number" name={pInfo.label} domain={['auto', 'auto']}
                    tick={{ fontSize: 11, fill: '#94a3b8' }}
                    label={{ value: pInfo.label, position: 'insideBottom', offset: -15, fill: '#94a3b8', fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11, fill: '#94a3b8' }}
                    label={{ value: 'Crop Yield Index', angle: -90, position: 'insideLeft', fill: '#94a3b8', fontSize: 11 }} />
                  <Tooltip contentStyle={{ background: 'var(--bg-secondary)', border: '1px solid var(--border)', borderRadius: 8, fontSize: 12 }}
                    formatter={(val, name) => [val?.toFixed(3), name]} />
                  <Scatter name="Observations" data={data.scatter} fill={pInfo.color} opacity={0.6} r={4} />
                  <Line data={data.regression_line} type="monotone" dataKey="y" stroke="#00d4aa" strokeWidth={2.5} dot={false} name="Regression Line" isAnimationActive={false} />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
          </motion.div>

          {/* Residuals */}
          <motion.div variants={itemVariants} className="card">
            <div className="card-title" style={{ marginBottom: 16 }}>Residual Plot</div>
            <div style={{ height: 220 }}>
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={data.residual_plot} margin={{ top: 10, right: 20, bottom: 20, left: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
                  <XAxis dataKey="x" tick={{ fontSize: 10, fill: '#94a3b8' }}
                    label={{ value: 'Fitted Values', position: 'insideBottom', offset: -10, fill: '#94a3b8', fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 10, fill: '#94a3b8' }}
                    label={{ value: 'Residuals', angle: -90, position: 'insideLeft', fill: '#94a3b8', fontSize: 10 }} />
                  <Tooltip contentStyle={{ background: 'var(--bg-secondary)', border: '1px solid var(--border)', borderRadius: 8, fontSize: 12 }} />
                  <ReferenceLine y={0} stroke="rgba(255,255,255,0.2)" strokeDasharray="4 4" />
                  <Scatter name="Residual" data={data.residual_plot.map(d => ({ x: d.x, y: d.residual }))} fill={pInfo.color} opacity={0.6} r={3} />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
          </motion.div>
        </>
      )}
    </motion.div>
  );
}

function MultipleRegressionTab({ datasetId }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [inputs, setInputs] = useState({ T: '', R: '', H: '', W: '' });
  const [prediction, setPrediction] = useState(null);
  const [predLoading, setPredLoading] = useState(false);

  useEffect(() => {
    if (!datasetId) return;
    setLoading(true);
    api.get(`/regression/multiple/?dataset_id=${datasetId}`)
      .then(res => setData(res.data))
      .catch(err => setError(err.response?.data?.error || 'Error'))
      .finally(() => setLoading(false));
  }, [datasetId]);

  const handlePredict = async () => {
    const missing = Object.entries(inputs).filter(([, v]) => v === '').map(([k]) => k);
    if (missing.length) { setError(`Fill in: ${missing.join(', ')}`); return; }
    setPredLoading(true);
    setPrediction(null);
    setError('');
    try {
      const res = await api.post('/predict/', {
        dataset_id: datasetId,
        T: parseFloat(inputs.T), R: parseFloat(inputs.R),
        H: parseFloat(inputs.H), W: parseFloat(inputs.W),
      });
      setPrediction(res.data);
    } catch (err) {
      setError(err.response?.data?.error || 'Prediction failed');
    } finally {
      setPredLoading(false);
    }
  };

  if (loading) return <div className="loading-state"><div className="spinner" /><span>Fitting multiple regression…</span></div>;
  if (error && !data) return <div className="alert alert-error">⚠ {error}</div>;
  if (!data) return null;

  const coefs = data.coefficients || {};
  const avp = data.actual_vs_predicted || [];
  const residData = data.residuals?.map((r, i) => ({ i, r, fitted: data.fitted_values?.[i] })) || [];

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    show: { opacity: 1, y: 0, transition: { type: 'spring' } }
  };

  return (
    <motion.div initial="hidden" animate="show" variants={{ show: { transition: { staggerChildren: 0.1 } } }}>
      {/* Model summary */}
      <div className="grid-4" style={{ marginBottom: 24 }}>
        {[
          { label: 'R²', value: data.r_squared },
          { label: 'Adj R²', value: data.adj_r_squared },
          { label: 'F-Statistic', value: data.f_statistic },
          { label: 'AIC', value: data.aic },
        ].map(s => (
          <div key={s.label} className="stat-card" style={{ borderTop: '2px solid var(--accent-primary)' }}>
            <div className="stat-label" style={{ marginBottom: 6 }}>{s.label}</div>
            <div className="stat-value" style={{ fontSize: 18, color: 'var(--accent-primary)' }}>
              {typeof s.value === 'number' ? s.value.toFixed(4) : '—'}
            </div>
          </div>
        ))}
      </div>

      {/* Equation */}
      <motion.div variants={itemVariants} className="equation-box" style={{ marginBottom: 24 }}>{data.equation}</motion.div>

      {/* Coefficients table */}
      <motion.div variants={itemVariants} className="card" style={{ marginBottom: 24 }}>
        <div className="card-title" style={{ marginBottom: 16 }}>Regression Coefficients</div>
        <div className="table-wrapper">
          <table>
            <thead>
              <tr><th>Variable</th><th>Coefficient</th><th>Std Error</th><th>t-Statistic</th><th>p-Value</th><th>Significance</th></tr>
            </thead>
            <tbody>
              {Object.entries(coefs).map(([name, c]) => (
                <tr key={name}>
                  <td><span style={{ fontWeight: 600, color: 'var(--accent-primary)', fontFamily: 'Inter' }}>{name}</span></td>
                  <td>{c.coef.toFixed(6)}</td>
                  <td>{c.std_err.toFixed(6)}</td>
                  <td>{c.t_stat.toFixed(4)}</td>
                  <td>{c.p_value.toFixed(6)}</td>
                  <td>
                    <span className={`badge ${c.p_value < 0.001 ? 'badge-success' : c.p_value < 0.05 ? 'badge-info' : 'badge-warning'}`}>
                      {c.p_value < 0.001 ? '***' : c.p_value < 0.01 ? '**' : c.p_value < 0.05 ? '*' : 'ns'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </motion.div>

      {/* Actual vs Predicted */}
      <motion.div variants={itemVariants} className="card" style={{ marginBottom: 24 }}>
        <div className="card-title" style={{ marginBottom: 16 }}>Actual vs Predicted</div>
        <div style={{ height: 260 }}>
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={avp.slice(0, 60)} margin={{ top: 10, right: 20, bottom: 20, left: 20 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
              <XAxis tick={{ fontSize: 10, fill: '#94a3b8' }} label={{ value: 'Observation', position: 'insideBottom', offset: -10, fill: '#94a3b8', fontSize: 11 }} />
              <YAxis tick={{ fontSize: 10, fill: '#94a3b8' }} />
              <Tooltip contentStyle={{ background: 'var(--bg-secondary)', border: '1px solid var(--border)', borderRadius: 8, fontSize: 12 }} />
              <Line type="monotone" dataKey="actual" stroke="#fbbf24" strokeWidth={2} dot={false} name="Actual" isAnimationActive={false} />
              <Line type="monotone" dataKey="predicted" stroke="#00d4aa" strokeWidth={2} dot={false} name="Predicted" strokeDasharray="5 3" isAnimationActive={false} />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </motion.div>

      {/* Prediction Form */}
      <motion.div variants={itemVariants} className="card" style={{ background: 'linear-gradient(135deg, rgba(255,255,255,0.04), rgba(59,130,246,0.05))' }}>
        <div className="card-title" style={{ marginBottom: 6 }}>🔮 Predict Crop Yield Index</div>
        <p style={{ fontSize: 13, color: 'var(--text-secondary)', marginBottom: 20 }}>
          Enter values for all 4 predictor variables to get a predicted Crop Yield Index with 95% prediction interval.
        </p>
        {error && <div className="alert alert-error">⚠ {error}</div>}
        <div className="grid-4" style={{ marginBottom: 20 }}>
          {PREDICTORS.map(p => (
            <div key={p.key} className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label">
                <span className={`var-pill ${p.key}`}>{p.key}</span> {p.label}
              </label>
              <input
                id={`predict-input-${p.key}`}
                type="number"
                className="form-input"
                value={inputs[p.key]}
                onChange={e => setInputs(prev => ({ ...prev, [p.key]: e.target.value }))}
                placeholder={p.key === 'T' ? 'e.g. 25' : p.key === 'R' ? 'e.g. 80' : p.key === 'H' ? 'e.g. 65' : 'e.g. 12'}
              />
            </div>
          ))}
        </div>
        <button className="btn btn-primary" onClick={handlePredict} disabled={predLoading} id="btn-predict-yield">
          {predLoading ? '⏳ Predicting…' : '🔮 Predict Yield'}
        </button>

        {prediction && (
          <div className="prediction-result" style={{ marginTop: 24 }}>
            <div className="prediction-value">{prediction.predicted.toFixed(1)}</div>
            <div className="prediction-label">Predicted Crop Yield Index (0–100)</div>
            <div className="prediction-interval">
              <div className="pi-item">
                <div className="pi-value" style={{ color: '#60a5fa' }}>{prediction.prediction_interval?.lower?.toFixed(2)}</div>
                <div className="pi-label">95% PI Lower</div>
              </div>
              <div className="pi-item">
                <div className="pi-value" style={{ color: '#f87171' }}>{prediction.prediction_interval?.upper?.toFixed(2)}</div>
                <div className="pi-label">95% PI Upper</div>
              </div>
              <div className="pi-item">
                <div className="pi-value" style={{ color: '#34d399' }}>{prediction.confidence_interval?.lower?.toFixed(2)}</div>
                <div className="pi-label">95% CI Lower</div>
              </div>
              <div className="pi-item">
                <div className="pi-value" style={{ color: '#a78bfa' }}>{prediction.confidence_interval?.upper?.toFixed(2)}</div>
                <div className="pi-label">95% CI Upper</div>
              </div>
            </div>
          </div>
        )}
      </motion.div>
    </motion.div>
  );
}

export default function RegressionPanel({ datasetId }) {
  const [tab, setTab] = useState('simple');

  if (!datasetId) return <div className="empty-state"><div className="empty-icon">⟋</div><h3>No Dataset</h3><p>Upload data first.</p></div>;

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
      <div className="page-header">
        <div className="breadcrumb">🌾 MACFF <span>›</span> Regression & Prediction</div>
        <h1>Regression Analysis</h1>
        <p className="subtitle">Simple and multiple linear regression with live yield prediction</p>
      </div>

      <div className="tabs">
        <button id="tab-simple-reg" className={`tab-btn ${tab === 'simple' ? 'active' : ''}`} onClick={() => setTab('simple')}>
          📈 Simple Regression
        </button>
        <button id="tab-multiple-reg" className={`tab-btn ${tab === 'multiple' ? 'active' : ''}`} onClick={() => setTab('multiple')}>
          🔢 Multiple Regression
        </button>
      </div>

      {tab === 'simple' ? <SimpleRegressionTab datasetId={datasetId} /> : <MultipleRegressionTab datasetId={datasetId} />}
    </motion.div>
  );
}
