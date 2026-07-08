import { motion } from 'framer-motion';
import Tilt from 'react-parallax-tilt';

export default function Dashboard({ onNavigate, datasetId, datasetMeta }) {
  const containerVariants = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: { staggerChildren: 0.15 }
    }
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 30 },
    show: { opacity: 1, y: 0, transition: { type: 'spring', stiffness: 100 } }
  };

  return (
    <motion.div
      variants={containerVariants}
      initial="hidden"
      animate="show"
      style={{
        minHeight: 'calc(100vh - 160px)',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center'
      }}
    >
      <Tilt tiltMaxAngleX={4} tiltMaxAngleY={4} scale={1.02} transitionSpeed={1500} glareEnable={true} glareMaxOpacity={0.15}>
        <motion.div variants={itemVariants} className="card" style={{ padding: '80px 60px', textAlign: 'center', marginBottom: 40, border: '1px solid rgba(16, 185, 129, 0.3)' }}>
          <motion.div 
            initial={{ scale: 0.8, opacity: 0 }} 
            animate={{ scale: 1, opacity: 1 }} 
            transition={{ delay: 0.2, type: 'spring' }}
            style={{ fontSize: 80, marginBottom: 24 }}
          >
            🌾
          </motion.div>
          <h1 style={{ fontSize: 64, fontWeight: 800, marginBottom: 24, letterSpacing: '-0.03em', lineHeight: 1.1 }}>
            Multivariate Agro-Climatic<br/>
            <span style={{ color: 'var(--accent-primary)' }}>Forecasting Framework</span>
          </h1>
          <p style={{ fontSize: 20, color: 'var(--text-secondary)', maxWidth: 800, margin: '0 auto 48px', lineHeight: 1.6 }}>
            An advanced, immersive analytical engine for decoding the intricate relationships between temperature, rainfall, humidity, wind, and crop yield using high-dimensional statistics.
          </p>
          
          {!datasetId ? (
            <button className="btn btn-primary" onClick={() => onNavigate('upload')} style={{ fontSize: 18, padding: '20px 48px' }}>
              Initialize Engine
            </button>
          ) : (
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 16, background: 'rgba(0,0,0,0.4)', padding: '16px 32px', borderRadius: 100, border: '1px solid rgba(16,185,129,0.3)' }}>
              <span style={{ color: 'var(--accent-primary)', fontSize: 24 }}>✓</span>
              <div style={{ textAlign: 'left' }}>
                <div style={{ fontSize: 13, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.1em' }}>Active Dataset</div>
                <div style={{ fontSize: 16, fontWeight: 700, color: '#fff' }}>{datasetMeta?.fileName} ({datasetMeta?.rowCount} records)</div>
              </div>
              <button className="btn btn-secondary" onClick={() => onNavigate('descriptive')} style={{ marginLeft: 16 }}>
                View Analysis
              </button>
            </div>
          )}
        </motion.div>
      </Tilt>

      <motion.div variants={itemVariants} className="grid-3" style={{ marginTop: 'auto' }}>
        {[
          { title: 'Probability Engine', desc: 'Fit Gamma, Beta, Weibull, and Normal distributions to climatic vectors automatically.', icon: '🎲', nav: 'distributions' },
          { title: 'Confidence Intervals', desc: 'Calculate tight t-distribution intervals for population parameters at any significance level.', icon: '↔', nav: 'confidence' },
          { title: 'Predictive Modeling', desc: 'Deploy simple and multiple OLS regression to forecast crop yield with precision.', icon: '🔮', nav: 'regression' },
        ].map(feature => (
          <Tilt key={feature.title} tiltMaxAngleX={8} tiltMaxAngleY={8} scale={1.05} glareEnable={true} glareMaxOpacity={0.1}>
            <div 
              className="stat-card" 
              style={{ cursor: 'pointer', height: '100%', borderTop: '2px solid var(--accent-primary)' }}
              onClick={() => onNavigate(datasetId ? feature.nav : 'upload')}
            >
              <div style={{ fontSize: 48, marginBottom: 20 }}>{feature.icon}</div>
              <h3 style={{ fontSize: 20, fontWeight: 700, marginBottom: 12, color: '#fff' }}>{feature.title}</h3>
              <p style={{ fontSize: 15, color: 'var(--text-secondary)', lineHeight: 1.5 }}>{feature.desc}</p>
            </div>
          </Tilt>
        ))}
      </motion.div>
    </motion.div>
  );
}
