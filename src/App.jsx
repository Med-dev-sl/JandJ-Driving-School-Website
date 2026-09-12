import { Routes, Route } from 'react-router-dom'
import Header from './components/Header'
import Hero from './components/Hero'
import Statistics from './components/Statistics'
import Programs from './components/Programs'

function App() {
  return (
    <div className="app-shell">
      <Header />
      <main>
        <Routes>
          <Route path="/" element={<><Hero /><Statistics /></>} />
          <Route path="/programs" element={<Programs />} />
        </Routes>
      </main>
    </div>
  )
}

export default App