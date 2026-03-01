import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

const Navbar = () => {
  const { user, logout, isAuthenticated } = useAuth()
  const navigate = useNavigate()

  const handleLogout = () => {
    logout()
    navigate('/')
  }

  return (
    <nav className="navbar">
      <div className="container">
        <Link to="/" className="navbar-brand">Punarvoba</Link>
        
        <div className="navbar-menu">
          <Link to="/alumni">Alumni</Link>
          <Link to="/events">Events</Link>
          <Link to="/photos">Photos</Link>
          
          {isAuthenticated ? (
            <>
              <Link to="/financial-support">Financial Support</Link>
              <Link to="/profile">Profile</Link>
              <button onClick={handleLogout} className="secondary">
                Logout
              </button>
            </>
          ) : (
            <>
              <Link to="/login">Login</Link>
              <Link to="/register">
                <button className="primary">Register</button>
              </Link>
            </>
          )}
        </div>
      </div>
    </nav>
  )
}

export default Navbar
