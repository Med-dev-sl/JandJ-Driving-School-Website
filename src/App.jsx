import { Routes, Route } from 'react-router-dom'
import Header from './components/Header'
import Hero from './components/Hero'
import Statistics from './components/Statistics'
import Programs from './components/Programs'
import ProgramsPreview from './components/ProgramsPreview'
import LandingMission from './components/LandingMission'
import StudentSuccess from './components/StudentSuccess'
import LandingContact from './components/LandingContact'
import Contact from './components/Contact'
import About from './components/About'

function App() {
  return (
    <div className="app-shell">
      <Header />
      <main>
        <Routes>
          <Route path="/" element={<><Hero /><Statistics /><ProgramsPreview /><LandingMission /><StudentSuccess /><LandingContact /></>} />
          <Route path="/about" element={<About />} />
          <Route path="/programs" element={<Programs />} />
          <Route path="/contact" element={<Contact />} />
        </Routes>
      </main>
    </div>
  )
}

export default App