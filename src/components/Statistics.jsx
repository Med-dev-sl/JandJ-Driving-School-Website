import { useEffect, useState } from 'react'
import './Statistics.css'

export default function Statistics(){
  const [stats, setStats] = useState(null)

  useEffect(()=>{
    fetch('http://127.0.0.1:8000/api/cms/statistics/')
      .then(r=> r.json())
      .then(d=> setStats(d))
      .catch(()=> setStats({first_time_pass_rate:98, years_experience:15, confident_drivers_display:'5k+', average_rating:5.0}))
  },[])

  if(!stats) return (
    <section className="stats" aria-busy="true">
      <div className="stats-inner"><div className="hero-loader"><span className="loader-spinner" aria-hidden="true"></span></div></div>
    </section>
  )

  const items = [
    {value: `${stats.first_time_pass_rate}%`, label: 'FIRST-TIME PASS RATE'},
    {value: `${stats.years_experience}+`, label: 'YEARS EXPERIENCE'},
    {value: stats.confident_drivers_display || `${stats.confident_drivers}+`, label: 'CONFIDENT DRIVERS'},
    {value: Number(stats.average_rating).toFixed(1), label: 'AVERAGE RATING'},
  ]

  return (
    <section className="stats" aria-label="Key statistics">
      <div className="stats-inner">
        {items.map((it,i)=>(
          <div key={i} className="stat-item">
            <div className="stat-value">{it.value}</div>
            <div className="stat-label">{it.label}</div>
          </div>
        ))}
      </div>
    </section>
  )
}