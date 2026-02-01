import { Routes, Route } from 'react-router-dom'
import Layout from './components/layout/Layout'
import SchedulePage from './pages/SchedulePage'
import LivePage from './pages/LivePage'
import ReplayPage from './pages/ReplayPage'

function App() {
  return (
    <Layout>
      <Routes>
        <Route path="/" element={<SchedulePage />} />
        <Route path="/live" element={<LivePage />} />
        <Route path="/live/:sessionKey" element={<LivePage />} />
        <Route path="/replay" element={<ReplayPage />} />
        <Route path="/replay/:sessionKey" element={<ReplayPage />} />
      </Routes>
    </Layout>
  )
}

export default App
