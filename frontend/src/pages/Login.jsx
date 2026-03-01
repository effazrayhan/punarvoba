import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import axios from 'axios'

const Login = () => {
  const [formData, setFormData] = useState({
    email: '',
    phone: '',
    password: ''
  })
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [loading, setLoading] = useState(false)
  const [requiresVerification, setRequiresVerification] = useState(false)
  const [verificationData, setVerificationData] = useState(null)
  
  const navigate = useNavigate()

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value })
    setError('')
    setSuccess('')
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setSuccess('')
    setLoading(true)

    if (!formData.email && !formData.phone) {
      setError('Please enter either email or phone number')
      setLoading(false)
      return
    }

    try {
      const response = await axios.post('/api/auth/login', {
        email: formData.email || formData.phone,
        phone: formData.phone || formData.email,
        password: formData.password
      })

      if (response.data.success) {
        // Save token and user data
        localStorage.setItem('token', response.data.data.token)
        localStorage.setItem('user', JSON.stringify(response.data.data.user))
        axios.defaults.headers.common['Authorization'] = `Bearer ${response.data.data.token}`
        
        navigate('/profile')
      }
    } catch (err) {
      const errorData = err.response?.data
      
      if (errorData?.data?.requiresVerification) {
        // User needs to complete verification
        setRequiresVerification(true)
        setVerificationData(errorData.data)
        setError(errorData.message)
      } else {
        setError(errorData?.message || 'Login failed')
      }
    } finally {
      setLoading(false)
    }
  }

  const handleContinueVerification = () => {
    if (verificationData?.step === 'email_pending') {
      navigate('/register')
    } else if (verificationData?.step === 'phone_pending') {
      navigate(`/verify-phone/${verificationData.userId}`)
    }
  }

  return (
    <div className="container" style={{ maxWidth: '500px', padding: '2rem 0' }}>
      <div className="card">
        <h2 className="text-center mb-4">Login</h2>
        
        {error && (
          <div className={`mb-3 ${requiresVerification ? '' : 'error-message'}`}>
            {requiresVerification ? (
              <div style={{ 
                padding: '1rem', 
                backgroundColor: '#fef3c7', 
                borderRadius: '0.5rem',
                border: '1px solid #f59e0b'
              }}>
                <p style={{ margin: '0 0 1rem 0', color: '#92400e' }}>{error}</p>
                <button 
                  onClick={handleContinueVerification}
                  className="primary"
                  style={{ width: '100%' }}
                >
                  Complete Verification
                </button>
              </div>
            ) : (
              <div className="error-message">{error}</div>
            )}
          </div>
        )}
        
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Email</label>
            <input
              type="email"
              name="email"
              value={formData.email}
              onChange={handleChange}
              placeholder="Enter your email"
            />
          </div>
          
          <div className="form-group">
            <label>Or Phone Number</label>
            <input
              type="tel"
              name="phone"
              value={formData.phone}
              onChange={handleChange}
              placeholder="Enter your phone number"
            />
          </div>
          
          <div className="form-group">
            <label>Password</label>
            <input
              type="password"
              name="password"
              value={formData.password}
              onChange={handleChange}
              placeholder="Enter your password"
              required
            />
          </div>
          
          <button type="submit" className="primary" style={{ width: '100%' }} disabled={loading}>
            {loading ? 'Logging in...' : 'Login'}
          </button>
        </form>
        
        <p className="text-center mt-3">
          Don't have an account? <Link to="/register">Register</Link>
        </p>
      </div>
    </div>
  )
}

export default Login
