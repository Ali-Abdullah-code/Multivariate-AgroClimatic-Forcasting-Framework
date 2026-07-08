import { motion } from 'framer-motion';
import { LayoutDashboard, UploadCloud, BarChart2, Activity, LineChart, UnfoldHorizontal, Calculator } from 'lucide-react';

const NAV_ITEMS = [
  { id: 'dashboard',    icon: LayoutDashboard, label: 'Overview' },
  { id: 'upload',       icon: UploadCloud,     label: 'Data' },
  { id: 'descriptive',  icon: BarChart2,       label: 'Stats' },
  { id: 'distributions',icon: Activity,        label: 'Distributions' },
  { id: 'charts',       icon: LineChart,       label: 'Charts' },
  { id: 'confidence',   icon: UnfoldHorizontal,label: 'Confidence' },
  { id: 'regression',   icon: Calculator,      label: 'Predict' },
];

export default function Navbar({ activeView, onNavigate, datasetId }) {
  return (
    <motion.header 
      initial={{ y: -100 }}
      animate={{ y: 0 }}
      transition={{ type: 'spring', stiffness: 100, damping: 20 }}
      className="floating-navbar"
    >
      <div className="nav-container">
        <div className="nav-brand" onClick={() => onNavigate('dashboard')} style={{ cursor: 'pointer' }}>
          <motion.div
            animate={{ rotate: 360 }}
            transition={{ duration: 20, repeat: Infinity, ease: 'linear' }}
            style={{ fontSize: 24, marginRight: 12 }}
          >
            🌾
          </motion.div>
          <span className="brand-text">MACFF</span>
        </div>

        <nav className="nav-links">
          {NAV_ITEMS.map(item => {
            const Icon = item.icon;
            const isActive = activeView === item.id;
            return (
              <div
                key={item.id}
                className={`nav-link ${isActive ? 'active' : ''}`}
                onClick={() => onNavigate(item.id)}
              >
                <Icon size={16} strokeWidth={isActive ? 2.5 : 2} />
                <span className="link-text">{item.label}</span>
                {isActive && (
                  <motion.div layoutId="nav-indicator" className="nav-indicator" />
                )}
                {item.id === 'upload' && !datasetId && (
                  <span className="pulse-dot" />
                )}
              </div>
            );
          })}
        </nav>

        <div className="nav-status">
          {datasetId ? (
            <div className="dataset-badge success">Dataset Loaded</div>
          ) : (
            <div className="dataset-badge waiting">Awaiting Data</div>
          )}
        </div>
      </div>
    </motion.header>
  );
}
