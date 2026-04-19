import './App.css'
import React, { useCallback, useContext, useEffect, useState } from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import Login from './Pages/Login'
import Management from './Pages/Admin/Management'
import PersonalStats from './Pages/Operator/PersonalStats'
import OperatorPanel from './Pages/Operator/OperatorPanel'
import Dashboard from './Pages/Admin/Dashboard'
import Settings from './Pages/Admin/Settings'
import Analytics from './Pages/Admin/Analytics'
import OKnowledgeBase from './Pages/Operator/OKnowledgeBase'
import AKnowledgeBase from './Pages/Admin/AKnowledgeBase'
import Calls from './Pages/Admin/Calls'
import { useApi } from './Components/JS'

type user = { pk_user: string; login: string; is_admin: string };
type AuthContext = {
  csrf: string
  setCsrf: (token: string) => void
  token: string
  setToken: (csrfToken: string) => void
  user: { pk_user: string; login: string; is_admin: string }
  setUser: ({ pk_user, login, is_admin }: user) => void
  logout: () => void
}

export const AuthContext = React.createContext<AuthContext>({
  csrf: '',
  setCsrf: () => { },
  token: '',
  setToken: () => { },
  user: { pk_user: '', login: '', is_admin: '' },
  setUser: () => { },
  logout: () => { }
})

function App() {
  const initialToken = localStorage.getItem('auth_token') || '';
  const initialUser = JSON.parse(localStorage.getItem('auth_user') || '{"pk_user":"","login":"","is_admin":""}');

  const [csrf, setCsrf] = useState('')
  const [token, setToken] = useState(initialToken)
  const [user, setUser] = useState(initialUser)
  const api = useApi()
  const clear = () => api.clearAuthData()

  const logout = useCallback(() => {
    api.clearAuthData()
    setToken('')
    setUser({ pk_user: '', login: '', is_admin: '' })
  }, [api])

  useEffect(() => {
    const verifyToken = async () => {
      try {
        const response = await fetch(`http://127.0.0.1:8000/api/users/`, { method: 'GET', headers: { 'Content-Type': 'application/json', 'X-CSRFToken': csrf, 'Authorization': `Bearer ${token}` }, credentials: 'include' })
        if (response.status === 403) {
          const creds = api.getSavedCredentials()
          if (creds) {
            try { await api.autorization(creds, () => { }) }
            catch { clear() }
          } else clear()
        } else if (!response.ok) clear()
      }
      catch { clear() }
    }
    if (location.pathname !== '/login') verifyToken()
  }, [])

  return (
    <AuthContext.Provider value={{ csrf, setCsrf, token, setToken, user, setUser, logout }}>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/admin/*" element={<ProtectedRoute allowedRoles={['1']}><AdminRoutes /></ProtectedRoute>} />
          <Route path="/operator/*" element={<ProtectedRoute allowedRoles={['0']}><OperatorRoutes /></ProtectedRoute>} />
          <Route path="/" element={<Navigate to="/login" replace />} />
          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthContext.Provider>
  )
}

function ProtectedRoute({ children, allowedRoles }: { children: React.JSX.Element, allowedRoles: string[] }) {
  const { user } = useContext(AuthContext)
  if (!user.pk_user || !allowedRoles.includes(user.is_admin)) return <Navigate to="/login" />
  return children
}

function AdminRoutes() {
  return (
    <Routes>
      <Route path="dashboard" element={<Dashboard />} />
      <Route path="calls" element={<Calls />} />
      <Route path="knowledgeBase" element={<AKnowledgeBase />} />
      <Route path="analytics" element={<Analytics />} />
      <Route path="management" element={<Management />} />
      <Route path="settings" element={<Settings />} />
      <Route path="/" element={<Navigate to="/admin/dashboard" replace />} />
      <Route path="*" element={<Navigate to="/admin/management" replace />} />
    </Routes>
  )
}

function OperatorRoutes() {
  return (
    <Routes>
      <Route path="knowledgeBase" element={<OKnowledgeBase />} />
      <Route path="operatorPanel" element={<OperatorPanel />} />
      <Route path="personalStats" element={<PersonalStats />} />
      <Route path="/" element={<Navigate to="/operator/personalStats" replace />} />
      <Route path="*" element={<Navigate to="/operator/personalStats" replace />} />
    </Routes>
  )
}
export default App
