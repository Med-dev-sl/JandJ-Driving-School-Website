import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import './styles/fonts.css'
import './App.css'
import './index.css'
import { initTheme } from './theme.js'
import { initTextScale } from './accessibility.js'
import App from './App.jsx'
import { LanguageProvider } from './i18n.jsx'

initTheme()
initTextScale()

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <LanguageProvider>
        <App />
      </LanguageProvider>
    </BrowserRouter>
  </StrictMode>,
)
