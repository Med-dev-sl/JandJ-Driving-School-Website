import Header from './components/Header'
import Hero from './components/Hero'
import Statistics from './components/Statistics'

function App() {
  return (
    <div className="app-shell">
      <Header />
      <main id="home">
        <Hero />
        <Statistics />
      </main>
    </div>
  )
}

export default App
