import { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { ResponsiveContainer, PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import { StatCard, PageFade, CHART_COLORS, ORANGE } from '../components/ui';

const API = process.env.REACT_APP_API_URL || 'http://127.0.0.1:8000';

export default function Courses(){
  const [courses,setCourses]=useState([]);
  const [q,setQ]=useState('');
  useEffect(()=>{ fetch(`${API}/api/cms/programs/`).then(r=>r.json()).then(d=> setCourses(d.programs||[])).catch(()=>{}); },[]);
  const filtered=courses.filter(c=> (c.title+c.slug).toLowerCase().includes(q.toLowerCase()));

  const prices = useMemo(()=> filtered.map(c=>({ name:(c.title||'').split(' ')[0]||'—', value:Number(c.price)||0 })), [filtered]);
  const tags = useMemo(()=>{
    const m={};
    filtered.forEach(c=>{ const k=c.tag||'Untagged'; m[k]=(m[k]||0)+1; });
    return Object.entries(m).map(([name,value])=>({name,value}));
  }, [filtered]);
  const avgPrice = useMemo(()=> filtered.length ? Math.round(filtered.reduce((s,c)=> s+(Number(c.price)||0),0)/filtered.length) : 0, [filtered]);

  return (
    <div>
      <motion.div
        className="dash-hero dash-hero-slim"
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: [0.2, 0.8, 0.2, 1] }}
      >
        <span className="dash-orb dash-orb-a" aria-hidden="true" />
        <div className="dash-hero-text">
          <p className="dash-eyebrow">Course catalog</p>
          <h1>My Courses</h1>
          <p>{filtered.length} programs • avg SLe {avgPrice.toLocaleString()}</p>
        </div>
      </motion.div>

      <div className="stat-grid stat-grid-3">
        <StatCard icon="menu_book" label="Programs" value={filtered.length} hint="in catalog" accent={ORANGE} delay={0.05} />
        <StatCard icon="sell" label="Avg price" value={avgPrice} hint="SLe per program" accent="#0f5132" delay={0.1} />
        <StatCard icon="sell" label="Categories" value={tags.length} hint="distinct tags" accent="#7c3aed" delay={0.15} />
      </div>

      {!!filtered.length && (
        <div className="grid2">
          <PageFade delay={0.2}>
            <div className="card chart-card">
              <h2>Price per program (SLe)</h2>
              <div className="chart-wrap chart-wrap-sm">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={prices} margin={{ left: -8, right: 8, top: 8, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f2f3f5" />
                    <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#6b7280' }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fontSize: 11, fill: '#6b7280' }} axisLine={false} tickLine={false} />
                    <Tooltip contentStyle={{ borderRadius: 0, border: '1.5px solid #f99652', fontSize: 12 }} />
                    <Bar dataKey="value" fill={ORANGE} radius={[0, 0, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </PageFade>
          <PageFade delay={0.26}>
            <div className="card chart-card">
              <h2>Programs by category</h2>
              <div className="chart-wrap chart-wrap-sm">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={tags} dataKey="value" nameKey="name" innerRadius={48} outerRadius={72} paddingAngle={3} stroke="#fff" strokeWidth={2}>
                      {tags.map((_, i) => <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />)}
                    </Pie>
                    <Tooltip contentStyle={{ borderRadius: 0, border: '1.5px solid #f99652', fontSize: 12 }} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="legend">
                {tags.map((t, i) => (
                  <span key={t.name}><i style={{ background: CHART_COLORS[i % CHART_COLORS.length] }} />{t.name} <b>{t.value}</b></span>
                ))}
              </div>
            </div>
          </PageFade>
        </div>
      )}

      <PageFade delay={0.3}>
        <div className="search-bar">
          <span className="material-icons">search</span>
          <input placeholder="Search courses…" value={q} onChange={e=>setQ(e.target.value)} />
        </div>
      </PageFade>

      <div style={{display:'grid', gap:12}}>
        {filtered.map((c,i)=> (
          <motion.div
            key={c.id}
            className="card course-row"
            initial={{ opacity: 0, x: 14 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.32 + i * 0.05 }}
            whileHover={{ x: 4, scale: 1.005 }}
          >
            <div className="course-thumb">{c.image ? <img src={c.image} alt="" /> : <span className="material-icons">directions_car</span>}</div>
            <div style={{flex:1, minWidth:0}}>
              <strong className="course-title">{c.title}</strong>
              <div style={{fontSize:12,color:'#6b7280'}}>{c.short_description||(c.description||'').slice(0,80)} • {c.duration} • SLe {c.price}</div>
              {!!c.price && (
                <div className="mini-price-track"><motion.div className="mini-price-bar" initial={{width:0}} animate={{width:`${Math.min(100,(Number(c.price)||0)/30)}%`}} transition={{duration:0.7, delay:0.4+i*0.05}} /></div>
              )}
            </div>
            <span className="course-tag">{c.tag||'—'}</span>
          </motion.div>
        ))}
        {!filtered.length && <p style={{color:'#6b7280'}}>No courses found.</p>}
      </div>
    </div>
  );
}
