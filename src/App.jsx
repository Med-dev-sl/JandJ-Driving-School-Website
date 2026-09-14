import { Routes, Route, Outlet } from 'react-router-dom'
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
import Gallery from './components/Gallery'
import SiteFooter from './components/SiteFooter'
import ChatBot from './components/ChatBot'
import ThemeToggle from './components/ThemeToggle'
import TextSize from './components/TextSize'
import RegistrationPage from './components/RegistrationPage'
import './styles/dark.css'
import './styles/textsize.css'

function MainLayout() {
  return (
    <>
      <Header />
      <main>
        <Outlet />
      </main>
      <SiteFooter />
    </>
  )
}

function App() {
  return (
    <div className="app-shell">
      <Routes>
        <Route element={<MainLayout />}>
          <Route path="/" element={<><Hero /><Statistics /><ProgramsPreview /><LandingMission /><StudentSuccess /><LandingContact /></>} />
          <Route path="/about" element={<About />} />
          <Route path="/programs" element={<Programs />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="/gallery" element={<Gallery />} />
        </Route>
        <Route path="/register" element={<RegistrationPage />} />
      </Routes>
      <TextSize />
      <ThemeToggle />
      <ChatBot />
    </div>
  )
}

export default App