import { BrowserRouter as Router, Routes, Route } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import Navbar from './components/Navbar'
import Home from './pages/Home'
import Login from './pages/Login'
import Register from './pages/Register'
import EmailVerify from './pages/EmailVerify'
import Alumni from './pages/Alumni'
import Photos from './pages/Photos'
import Events from './pages/Events'
import Aid from './pages/Aid'
import Profile from './pages/Profile'
import FinancialSupport from './pages/FinancialSupport'
import PrivateRoute from './components/PrivateRoute'

function App() {
  return (
    <AuthProvider>
      <Router>
        <div className="app">
          <Navbar />
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/verify-email/:token" element={<EmailVerify />} />
            <Route path="/alumni" element={<Alumni />} />
            <Route path="/photos" element={<Photos />} />
            <Route path="/events" element={<Events />} />
            <Route 
              path="/aid" 
              element={
                <PrivateRoute>
                  <Aid />
                </PrivateRoute>
              } 
            />
            <Route 
              path="/profile" 
              element={
                <PrivateRoute>
                  <Profile />
                </PrivateRoute>
              } 
            />
            <Route 
              path="/financial-support" 
              element={
                <PrivateRoute>
                  <FinancialSupport />
                </PrivateRoute>
              } 
            />
          </Routes>
        </div>
      </Router>
    </AuthProvider>
  )
}

export default App
