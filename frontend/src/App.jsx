import { Navigate, Route, Routes } from 'react-router-dom'
import HomePage from './pages/HomePage.jsx'
import EquipmentDetailPage from './pages/EquipmentDetailPage.jsx'
import MarketplacePage from './pages/MarketplacePage.jsx'

function App() {
  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/equipment/:id" element={<EquipmentDetailPage />} />
      <Route path="/equipment" element={<MarketplacePage />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

export default App
