export function Badge({ tone = 'neutral', children }) {
  return <span className={`admin-badge ${tone}`}>{children}</span>
}

export function Empty({ icon = 'inbox', title = 'No data', desc = 'There is nothing to show here yet.' }) {
  return (
    <div className="admin-empty">
      <span className="material-icons" style={{ fontSize: 32, color: '#cbd0d8' }}>{icon}</span>
      <div style={{ marginTop: 8, fontWeight: 700, color: '#344054' }}>{title}</div>
      <div style={{ fontSize: 12 }}>{desc}</div>
    </div>
  )
}
