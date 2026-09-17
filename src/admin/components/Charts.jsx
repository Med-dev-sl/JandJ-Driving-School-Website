import { Area, AreaChart, Bar, BarChart, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis, Line, LineChart, CartesianGrid } from 'recharts'

const COLORS = ['#f99652','#0f5132','#7c3aed','#964905','#554339','#06b6d4','#f43f5e','#22c55e']

export function MiniArea({ data, color='#f99652', dataKey='value' }){
  return (
    <ResponsiveContainer width="100%" height={40}>
      <AreaChart data={data} margin={{ left:0, right:0, top:4, bottom:0 }}>
        <Tooltip contentStyle={{ borderRadius:12, border:'1px solid #e6e8ec', fontSize:11 }} />
        <Area type="monotone" dataKey={dataKey} stroke={color} fill={color} fillOpacity={0.18} strokeWidth={2} dot={false} />
      </AreaChart>
    </ResponsiveContainer>
  )
}
export function MiniSpark({ data, color='#0f5132' }){
  return (
    <ResponsiveContainer width="100%" height={32}>
      <LineChart data={data}>
        <Line type="monotone" dataKey="value" stroke={color} strokeWidth={2} dot={false} />
      </LineChart>
    </ResponsiveContainer>
  )
}
export function RevenueArea({ data }){
  return (
    <ResponsiveContainer width="100%" height="100%">
      <AreaChart data={data} margin={{ left:8, right:12, top:8, bottom:0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#f2f3f5" />
        <XAxis dataKey="name" tick={{ fontSize:11, fill:'#6b7280' }} axisLine={false} tickLine={false} />
        <YAxis tick={{ fontSize:11, fill:'#6b7280' }} axisLine={false} tickLine={false} />
        <Tooltip contentStyle={{ borderRadius:12, border:'1px solid #e6e8ec', fontSize:12, boxShadow:'0 8px 24px rgba(16,24,40,0.08)' }} />
        <Area type="monotone" dataKey="inquiries" stroke="#f99652" fill="#fff2e8" strokeWidth={2} />
        <Area type="monotone" dataKey="registrations" stroke="#0f5132" fill="#e8f5ee" strokeWidth={2} />
      </AreaChart>
    </ResponsiveContainer>
  )
}
export function BarSimple({ data, dataKey='value', color='#7c3aed' }){
  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={data}>
        <XAxis dataKey="name" tick={{ fontSize:11, fill:'#6b7280' }} axisLine={false} tickLine={false} />
        <YAxis tick={{ fontSize:11, fill:'#6b7280' }} axisLine={false} tickLine={false} />
        <Tooltip contentStyle={{ borderRadius:12, border:'1px solid #e6e8ec', fontSize:12 }} />
        <Bar dataKey={dataKey} radius={[8,8,0,0]} fill={color} />
      </BarChart>
    </ResponsiveContainer>
  )
}
export function Donut({ data }){
  return (
    <ResponsiveContainer width="100%" height="100%">
      <PieChart>
        <Pie data={data} dataKey="value" nameKey="name" innerRadius={52} outerRadius={78} paddingAngle={3} stroke="#fff" strokeWidth={2}>
          {data.map((_,i)=>(<Cell key={i} fill={COLORS[i % COLORS.length]} />))}
        </Pie>
        <Tooltip contentStyle={{ borderRadius:12, border:'1px solid #e6e8ec', fontSize:12 }} />
      </PieChart>
    </ResponsiveContainer>
  )
}
export function TrendLine({ data }){
  return (
    <ResponsiveContainer width="100%" height="100%">
      <LineChart data={data} margin={{ left:8, right:12, top:8, bottom:0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#f2f3f5" />
        <XAxis dataKey="name" tick={{ fontSize:11, fill:'#6b7280' }} axisLine={false} tickLine={false} />
        <YAxis tick={{ fontSize:11, fill:'#6b7280' }} axisLine={false} tickLine={false} />
        <Tooltip contentStyle={{ borderRadius:12, border:'1px solid #e6e8ec', fontSize:12 }} />
        <Line type="monotone" dataKey="value" stroke="#f99652" strokeWidth={2.5} dot={{ r:3, strokeWidth:2 }} activeDot={{ r:5 }} />
      </LineChart>
    </ResponsiveContainer>
  )
}
