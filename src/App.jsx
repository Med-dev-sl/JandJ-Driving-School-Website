import { Routes, Route, Outlet, useLocation } from 'react-router-dom'
import Header from './components/Header'
import Hero from './components/Hero'
import AppDownload from './components/AppDownload'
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
import Verify from './components/Verify'
import './styles/dark.css'
import './styles/textsize.css'
// Admin
import { AuthProvider } from './admin/context/AuthContext'
import AdminLayout from './admin/AdminLayout'
import AdminLogin from './admin/pages/Login'
import Dashboard from './admin/pages/Dashboard'
import Courses from './admin/pages/Courses'
import Inquiries from './admin/pages/Inquiries'
import Students from './admin/pages/Students'
import GalleryAdmin from './admin/pages/Gallery'
import Banners from './admin/pages/Banners'
import Testimonials from './admin/pages/Testimonials'
import AboutEditor from './admin/pages/AboutEditor'
import ContactEditor from './admin/pages/ContactEditor'
import FooterEditor from './admin/pages/FooterEditor'
import Languages from './admin/pages/Languages'
import Users from './admin/pages/Users'
import StatisticsPage from './admin/pages/Statistics'
import Schedules from './admin/pages/Schedules'
import IDCards from './admin/pages/IDCards'
import PinTokens from './admin/pages/PinTokens'
import Certificates from './admin/pages/Certificates'
import Payments from './admin/pages/Payments'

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
  const location = useLocation()
  const isAdmin = location.pathname.startsWith('/admin')
  return (
    <AuthProvider>
      <div className="app-shell">
        <Routes>
          {/* Public site */}
          <Route element={<MainLayout />}>
            <Route path="/" element={<><Hero /><AppDownload /><Statistics /><ProgramsPreview /><LandingMission /><StudentSuccess /><LandingContact /></>} />
            <Route path="/about" element={<About />} />
            <Route path="/programs" element={<Programs />} />
            <Route path="/contact" element={<Contact />} />
            <Route path="/gallery" element={<Gallery />} />
          </Route>
          <Route path="/register" element={<RegistrationPage />} />
          <Route path="/verify/:applicationNumber" element={<Verify />} />

          {/* Admin - every page fully managed in React (Django remains as fallback) */}
          <Route path="/admin/login" element={<AdminLogin />} />
          <Route path="/admin" element={<AdminLayout />}>
            <Route index element={<Dashboard />} />
            <Route path="schedules" element={<Schedules />} />
            <Route path="courses" element={<Courses />} />
            <Route path="banners" element={<Banners />} />
            <Route path="inquiries" element={<Inquiries />} />
            <Route path="students" element={<Students />} />
            <Route path="id-cards" element={<IDCards />} />
            <Route path="certificates" element={<Certificates />} />
            <Route path="payments" element={<Payments />} />
            <Route path="pin-tokens" element={<PinTokens />} />
            <Route path="gallery" element={<GalleryAdmin />} />
            <Route path="testimonials" element={<Testimonials />} />
            <Route path="about" element={<AboutEditor />} />
            <Route path="contact" element={<ContactEditor />} />
            <Route path="footer" element={<FooterEditor />} />
            <Route path="languages" element={<Languages />} />
            <Route path="statistics" element={<StatisticsPage />} />
            <Route path="users" element={<Users />} />
          </Route>
        </Routes>
        {!isAdmin && (
          <>
            <TextSize />
            <ThemeToggle />
            <ChatBot />
          </>
        )}
      </div>
    </AuthProvider>
  )
}

export default App