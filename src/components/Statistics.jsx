import { useEffect, useState } from 'react'
import './Statistics.css'

function useCountUp(target, duration=1600, decimals=0){
  const [val, setVal] = useState(0)
  useEffect(()=>{
    let raf = 0
    let start = null
    const step = (ts)=>{
      if(!start) start = ts
      const p = Math.min((ts - start)/duration, 1)
      const eased = 1 - Math.pow(1 - p, 3)
      const cur = target * eased
      setVal(decimals ? Number(cur.toFixed(decimals)) : Math.floor(cur))
      if(p < 1) raf = requestAnimationFrame(step)
      else setVal(target)
    }
    raf = requestAnimationFrame(step)
    return ()=> cancelAnimationFrame(raf)
  },[target, duration, decimals])
  return val
}

export default function Statistics(){
  const [stats, setStats] = useState(null)

  useEffect(()=>{
    const base = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000'
    fetch(`${base}/api/cms/statistics/`)
      .then(r=> r.json())
      .then(d=> setStats(d))
      .catch(()=> setStats({first_time_pass_rate:98, years_experience:15, confident_drivers:5000, confident_drivers_display:'5k+', average_rating:5.0}))
  },[])

  const pass = useCountUp(stats?.first_time_pass_rate ?? 98, 1600)
  const years = useCountUp(stats?.years_experience ?? 15, 1400)
  const drivers = useCountUp(stats?.confident_drivers ?? 5000, 1800)
  const rating = useCountUp(Number(stats?.average_rating ?? 5.0), 1300, 1)

  if(!stats) return (
    <section className="stats" aria-busy="true">
      <div className="stats-inner"><div className="hero-loader"><span className="loader-spinner" aria-hidden="true"></span></div></div>
    </section>
  )

  const items = [
    {value: `${pass}%`, label: 'FIRST-TIME PASS RATE'},
    {value: `${years}+`, label: 'YEARS EXPERIENCE'},
    {value: drivers >= 1000 ? `${(drivers/1000).toFixed(0)}k+` : `${drivers}+`, raw: drivers, label: 'CONFIDENT DRIVERS'},
    {value: rating.toFixed(1), label: 'AVERAGE RATING'},
  ]

  return (
    <section className="stats stats--animated" aria-label="Key statistics">
      <div className="stats-inner">
        {items.map((it,i)=>(
          <div key={i} className="stat-item" style={{animationDelay: `${i*0.12}s`}}>
            <div className="stat-value">{it.value}</div>
            <div className="stat-label">{it.label}</div>
          </div>
        ))}
      </div>
    </section>
  )
}