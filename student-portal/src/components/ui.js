import { useEffect, useState } from 'react';
import { motion, animate } from 'framer-motion';

export const ORANGE = '#f99652';
export const CHART_COLORS = ['#f99652', '#0f5132', '#7c3aed', '#964905', '#06b6d4', '#9aa1b1'];

export function CountUp({ value, suffix = '' }) {
  const [display, setDisplay] = useState(0);
  useEffect(() => {
    const controls = animate(0, Number(value) || 0, {
      duration: 0.9, ease: [0.2, 0.8, 0.2, 1],
      onUpdate: (v) => setDisplay(Math.round(v)),
    });
    return () => controls.stop();
  }, [value]);
  return <span>{display.toLocaleString()}{suffix}</span>;
}

export function StatCard({ icon, label, value, hint, accent, delay = 0, suffix = '', children }) {
  return (
    <motion.div
      className="stat-card"
      initial={{ opacity: 0, y: 14, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.45, delay, ease: [0.2, 0.8, 0.2, 1] }}
      whileHover={{ y: -4 }}
    >
      <div className="stat-top">
        <span className="stat-label">{label}</span>
        <span className="stat-icon" style={{ background: accent }}>
          <span className="material-icons" style={{ fontSize: 18 }}>{icon}</span>
        </span>
      </div>
      <div className="stat-value"><CountUp value={value} suffix={suffix} /></div>
      <div className="stat-hint">{hint}</div>
      {children}
    </motion.div>
  );
}

export function PageFade({ children, delay = 0 }) {
  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay, ease: [0.2, 0.8, 0.2, 1] }}>
      {children}
    </motion.div>
  );
}
