import { useMemo, useState } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { api, clearSession, readSession, saveSession } from './lib/api.js'
import LandingPage from './pages/LandingPage.jsx'
import AboutPage from './pages/AboutPage.jsx'
import LoginPage from './pages/LoginPage.jsx'
import StudentDashboard from './pages/StudentDashboard.jsx'
import StaffDashboard from './pages/StaffDashboard.jsx'
import CheckPage from './pages/CheckPage.jsx'
import { AuthContext, useAuth } from './lib/AuthContext.jsx'

function ProtectedRoute({ roles, children }) {
  const { user } = useAuth()
  if (!user) return <Navigate to="/login" replace />
  if (!roles.includes(user.role)) return <Navigate to={user.role === 'student' ? '/student' : '/staff'} replace />
  return children
}

function AppRoutes() {
  const [session, setSession] = useState(readSession)
  const auth = useMemo(() => ({
    user: session?.user ?? null,
    async login(payload, registering = false) {
      const result = await api(`/auth/${registering ? 'register' : 'login'}`, { method: 'POST', body: payload })
      saveSession(result)
      setSession(result)
      return result
    },
    logout() {
      clearSession()
      setSession(null)
    },
  }), [session])
  return <AuthContext.Provider value={auth}>
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route path="/about" element={<AboutPage />} />
      <Route path="/login" element={session ? <Navigate to={session.user.role === 'student' ? '/student' : '/staff'} replace /> : <LoginPage />} />
      <Route path="/check-result" element={<CheckPage />} />
      <Route path="/student" element={<ProtectedRoute roles={['student']}><StudentDashboard /></ProtectedRoute>} />
      <Route path="/staff" element={<ProtectedRoute roles={['staff', 'admin']}><StaffDashboard /></ProtectedRoute>} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  </AuthContext.Provider>
}

export default function App() {
  return <BrowserRouter><AppRoutes /></BrowserRouter>
}
