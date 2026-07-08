import { useState, useEffect, useRef } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import Navbar from './components/Navbar';
import Dashboard from './components/Dashboard';
import UploadData from './components/UploadData';
import DescriptiveStats from './components/DescriptiveStats';
import DistributionPanel from './components/DistributionPanel';
import ConfidencePanel from './components/ConfidencePanel';
import RegressionPanel from './components/RegressionPanel';
import Charts from './components/Charts';

function RainEffect() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    let width = canvas.width = window.innerWidth;
    let height = canvas.height = window.innerHeight;

    const drops = [];
    for (let i = 0; i < 150; i++) {
      drops.push({
        x: Math.random() * width,
        y: Math.random() * height,
        length: Math.random() * 20 + 10,
        speed: Math.random() * 10 + 15,
        opacity: Math.random() * 0.3 + 0.1
      });
    }

    let animationId;
    const draw = () => {
      ctx.clearRect(0, 0, width, height);
      ctx.strokeStyle = 'white';
      ctx.lineWidth = 1;
      ctx.lineCap = 'round';

      for (let i = 0; i < drops.length; i++) {
        const d = drops[i];
        ctx.beginPath();
        ctx.moveTo(d.x, d.y);
        ctx.lineTo(d.x - d.length * 0.2, d.y + d.length);
        ctx.globalAlpha = d.opacity;
        ctx.stroke();

        d.y += d.speed;
        d.x -= d.speed * 0.2; // Angle of rain

        if (d.y > height) {
          d.y = -20;
          d.x = Math.random() * width + 50;
        }
      }
      animationId = requestAnimationFrame(draw);
    };
    draw();

    const handleResize = () => {
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };
    window.addEventListener('resize', handleResize);
    
    return () => {
      cancelAnimationFrame(animationId);
      window.removeEventListener('resize', handleResize);
    };
  }, []);

  return <canvas ref={canvasRef} style={{ width: '100%', height: '100%' }} />;
}

export default function App() {
  const [activeView, setActiveView] = useState('dashboard');
  const [datasetId, setDatasetId] = useState(null);
  const [datasetMeta, setDatasetMeta] = useState(null);

  const handleDatasetReady = (id, fileName, rowCount) => {
    setDatasetId(id);
    setDatasetMeta({ fileName, rowCount });
    setActiveView('descriptive');
  };

  const renderContent = () => {
    switch (activeView) {
      case 'dashboard': return <Dashboard activeView={activeView} onNavigate={setActiveView} datasetId={datasetId} datasetMeta={datasetMeta} />;
      case 'upload': return <UploadData onDatasetReady={handleDatasetReady} />;
      case 'descriptive': return <DescriptiveStats datasetId={datasetId} />;
      case 'distributions': return <DistributionPanel datasetId={datasetId} />;
      case 'confidence': return <ConfidencePanel datasetId={datasetId} />;
      case 'regression': return <RegressionPanel datasetId={datasetId} />;
      case 'charts': return <Charts datasetId={datasetId} />;
      default: return <Dashboard onNavigate={setActiveView} datasetId={datasetId} />;
    }
  };

  return (
    <div className="app-layout">
      {/* Cinematic Backgrounds */}
      <div className="cinematic-bg"></div>
      <div className="rain-container"><RainEffect /></div>
      <div className="cinematic-overlay"></div>

      <Navbar activeView={activeView} onNavigate={setActiveView} datasetId={datasetId} />

      <main className="main-content">
        <AnimatePresence mode="wait">
          <motion.div
            key={activeView}
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -30 }}
            transition={{ type: 'spring', stiffness: 200, damping: 20 }}
            className="page-content"
          >
            {renderContent()}
          </motion.div>
        </AnimatePresence>
      </main>
    </div>
  );
}
