import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import HomePage from './pages/HomePage.jsx'
import EquipmentDetailPage from './pages/EquipmentDetailPage.jsx'
import MarketplacePage from './pages/MarketplacePage.jsx'
import ApiTest from './components/common/ApiTest.jsx'
import LoginPage from './pages/LoginPage.jsx'
import RegisterPage from './pages/RegisterPage.jsx'
import ListEquipmentPage from './pages/ListEquipmentPage.jsx'
import MyListingsPage from './pages/MyListingsPage.jsx'
import AdminDashboardPage from './pages/AdminDashboardPage.jsx'
import IncomingRentalRequestsPage from './pages/IncomingRentalRequestsPage.jsx'
import MyRentalRequestsPage from './pages/MyRentalRequestsPage.jsx'
import MyRentalsPage from './pages/MyRentalsPage.jsx'
import { useAuth } from './context/AuthContext.jsx'

function ProtectedRoute({ children, requiredRole }) {
  const { isAuthenticated, isLoading, hasRole } = useAuth()
  const location = useLocation()

  if (isLoading) return <main className="listing-access-loading" role="status">Checking your session...</main>
  if (!isAuthenticated) return <Navigate to="/login" replace state={{ from: location }} />
  if (requiredRole && !hasRole(requiredRole)) return <Navigate to="/" replace />
  return children
}

function App() {
  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/equipment/:id" element={<EquipmentDetailPage />} />
      <Route path="/equipment" element={<MarketplacePage />} />
      <Route path="/api-test" element={<ApiTest />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/list-equipment" element={<ProtectedRoute><ListEquipmentPage /></ProtectedRoute>} />
      <Route path="/my-listings" element={<ProtectedRoute><MyListingsPage /></ProtectedRoute>} />
      <Route path="/my-rental-requests" element={<ProtectedRoute><MyRentalRequestsPage /></ProtectedRoute>} />
      <Route path="/my-rentals" element={<ProtectedRoute><MyRentalsPage /></ProtectedRoute>} />
      <Route path="/incoming-rental-requests" element={<ProtectedRoute><IncomingRentalRequestsPage /></ProtectedRoute>} />
      <Route path="/admin" element={<ProtectedRoute requiredRole="ADMIN"><AdminDashboardPage /></ProtectedRoute>} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

export default App
