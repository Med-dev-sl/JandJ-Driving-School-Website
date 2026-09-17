import { useEffect, useState, useMemo } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useOutletContext } from 'react-router-dom'
import Topbar from '../components/Topbar'
import { Badge } from '../components/DataTable'
import { PageMotion } from '../components/Motion'
import { Donut, BarSimple } from '../components/Charts'
import { safeGet } from '../api/client'

export default function Gallery() {
  const { setOpen } = useOutletContext()
  const [items, setItems] = useState([
    { id:1, title:'Behind the Wheel', category:'trainers', is_video:false, duration:'', image:null, description:'Instructor guiding a student' },
    { id:2, title:'Dual-Pedal Fleet in Action', category:'vehicles', is_video:true, duration:'01:42', image:null, description:'Safety fleet demonstration' },
    { id:3, title:'Graduation Day', category:'success', is_video:false, image:null, description:'Celebrating new drivers' },
  ])
  const [filter, setFilter] = useState('all')
  const categoryData = useMemo(()=>{ const m={}; items.forEach(i=>{m[i.category]=(m[i.category]||0)+1}); return Object.entries(m).map(([name,value])=>({name,value}))},[items])

  useEffect(()=>{ safeGet('/api/cms/gallery/', null).then(d=>{
    if (d?.items) setItems(d.items.map(i=>({ ...i, image:i.image })))
  })},[])

  const filtered = items.filter(i => filter==='all' ? true : i.category===filter)

  return (
    <>
      <Topbar title="Gallery" subtitle={`${filtered.length} media items • Photos & videos across 4 categories`} onMenu={()=>setOpen(v=>!v)} actions={<button className="admin-primary-btn"><span className="material-icons" style={{fontSize:18}}>add_a_photo</span> Add Media</button>} />
      <PageMotion className="admin-content">
        <div className="admin-chart-grid cols-2" style={{marginBottom:14}}>
          <motion.div className="admin-card admin-card--glass" initial={{opacity:0,y:10}} animate={{opacity:1,y:0}} transition={{delay:0.06}}>
            <div className="admin-card-header"><h2>Category mix</h2><p>trainers / vehicles / success / bts</p></div>
            <div className="admin-card-body"><div className="admin-chart-wrap sm"><Donut data={categoryData} /></div></div>
          </motion.div>
          <motion.div className="admin-card admin-card--glass" initial={{opacity:0,y:10}} animate={{opacity:1,y:0}} transition={{delay:0.10}}>
            <div className="admin-card-header"><h2>Media type</h2><p>photo vs video</p></div>
            <div className="admin-card-body"><div className="admin-chart-wrap sm"><BarSimple data={[{name:'Photo', value: items.filter(i=>!i.is_video).length},{name:'Video', value: items.filter(i=>i.is_video).length}]} color="#f99652" /></div></div>
          </motion.div>
        </div>
        <div className="admin-card" style={{ marginBottom:14 }}>
          <div className="admin-card-body" style={{ display:'flex', gap:10, alignItems:'center', flexWrap:'wrap' }}>
            {['all','trainers','vehicles','success','bts'].map(c=>(
              <button key={c} onClick={()=>setFilter(c)} className={filter===c ? 'admin-btn primary' : 'admin-btn'} style={{ textTransform:'capitalize' }}>{c==='bts' ? 'Behind the Scenes' : c}</button>
            ))}
            <span style={{ marginLeft:'auto', fontSize:12, color:'#6b7280' }}>Model: <code style={{fontSize:11}}>cms.GalleryItem</code></span>
          </div>
        </div>

        <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fill,minmax(240px,1fr))', gap:14 }}>
          {filtered.map((item,idx)=>(
            <motion.div key={item.id} className="admin-card" initial={{opacity:0,y:10,scale:0.98}} animate={{opacity:1,y:0,scale:1}} transition={{delay:0.12+idx*0.02}} whileHover={{y:-4, scale:1.01}} style={{ overflow:'hidden' }}>
              <div style={{ height:140, background:'#f2f3f5', display:'grid', placeItems:'center', position:'relative', overflow:'hidden', borderBottom:'1px solid #e6e8ec' }}>
                {item.image ? <img src={item.image} alt="" style={{ width:'100%', height:'100%', objectFit:'cover' }} /> : <span className="material-icons" style={{ fontSize:32, color:'#cbd0d8' }}>{item.is_video ? 'play_circle' : 'image'}</span>}
                {item.is_video && <span style={{ position:'absolute', right:8, bottom:8, background:'rgba(0,0,0,0.72)', color:'#fff', fontSize:11, padding:'2px 6px', borderRadius:999 }}>{item.duration || 'Video'}</span>}
              </div>
              <div style={{ padding:12 }}>
                <div style={{ fontWeight:700, fontSize:13, marginBottom:4 }}>{item.title}</div>
                <div style={{ fontSize:11, color:'#6b7280', marginBottom:8, minHeight:18 }}>{item.description || '—'}</div>
                <div style={{ display:'flex', gap:6, alignItems:'center', justifyContent:'space-between' }}>
                  <Badge tone={item.is_video ? 'warning' : 'neutral'}>{item.category}</Badge>
                  <div className="admin-actions-row"><button className="admin-btn-sm">Edit</button><button className="admin-btn-sm danger">Delete</button></div>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
        {!filtered.length && <motion.div className="admin-card" initial={{opacity:0}} animate={{opacity:1}} style={{ marginTop:14 }}><div style={{ padding:20, textAlign:'center', color:'#6b7280', fontSize:13 }}>No items in this category</div></motion.div>}
      </PageMotion>
    </>
  )
}