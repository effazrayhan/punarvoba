import { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import axios from 'axios'

const Register = () => {
  // Steps: 'email' -> 'email-verify' -> 'phone' -> 'phone-verify' -> 'success'
  const [step, setStep] = useState('email')
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
    phone: '',
    otp: ''
  })
  const [userId, setUserId] = useState(null)
  const [maskedPhone, setMaskedPhone] = useState('')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [loading, setLoading] = useState(false)
  const [resendTimer, setResendTimer] = useState(0)
  
  const navigate = useNavigate()

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value })
    setError('')
  }

  // Step 1: Submit email signup
  const handleEmailSubmit = async (e) => {
    e.preventDefault()
    setError('')
    
    if (formData.password !== formData.confirmPassword) {
      setError('Passwords do not match')
      return
    }

    if (formData.password.length < 6) {
      setError('Password must be at least 6 characters')
      return
    }

    setLoading(true)

    try {
      const response = await axios.post('/api/auth/signup', {
        name: formData.name,
        email: formData.email,
        password: formData.password
      })

      if (response.data.success) {
        setUserId(response.data.data.userId)
        setStep('email-verify')
        setSuccess(response.data.message)
      } else {
        setError(response.data.message)
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Registration failed')
    } finally {
      setLoading(false)
    }
  }

  // Step 2: Check email verification status
  const checkVerificationStatus = async () => {
    if (!userId) return
    
    try {
      const response = await axios.get(`/api/auth/verification-status/${userId}`)
      const status = response.data.data.verificationStatus
      
      if (status.signupStep === 'phone_pending') {
        setStep('phone')
      } else if (status.signupStep === 'completed') {
        setStep('success')
        // Auto login
        setTimeout(() => navigate('/login'), 2000)
      }
    } catch (err) {
      console.error('Error checking status:', err)
    }
  }

  // Poll for verification status
  useEffect(() => {
    if (step === 'email-verify') {
      const interval = setInterval(checkVerificationStatus, 5000)
      return () => clearInterval(interval)
    }
  }, [step, userId])

  // Step 3: Add phone and send OTP
  const handlePhoneSubmit = async (e) => {
    e.preventDefault()
    setError('')

    if (!formData.phone || formData.phone.length < 10) {
      setError('Please enter a valid phone number')
      return
    }

    setLoading(true)

    try {
      const response = await axios.post('/api/auth/signup/add-phone', {
        userId,
        phone: formData.phone
      })

      if (response.data.success) {
        setMaskedPhone(response.data.data.phone)
        setStep('phone-verify')
        setSuccess(response.data.message)
        // Start resend timer
        setResendTimer(60)
        const timer = setInterval(() => {
          setResendTimer(prev => {
            if (prev <= 1) {
              clearInterval(timer)
              return 0
            }
            return prev - 1
          })
        }, 1000)
      } else {
        setError(response.data.message)
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to send OTP')
    } finally {
      setLoading(false)
    }
  }

  // Step 4: Verify OTP
  const handleOTPVerify = async (e) => {
    e.preventDefault()
    setError('')

    if (!formData.otp || formData.otp.length !== 6) {
      setError('Please enter the 6-digit OTP')
      return
    }

    setLoading(true)

    try {
      const response = await axios.post('/api/auth/signup/verify-phone', {
        userId,
        otp: formData.otp
      })

      if (response.data.success) {
        setStep('success')
        setSuccess(response.data.message)
        // Save token and redirect to login after a delay
        setTimeout(() => navigate('/login'), 3000)
      } else {
        setError(response.data.message)
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Verification failed')
    } finally {
      setLoading(false)
    }
  }

  // Resend OTP
  const handleResendOTP = async () => {
    if (resendTimer > 0) return
    
    try {
      const response = await axios.post('/api/auth/resend-phone-otp', { userId })
      if (response.data.success) {
        setSuccess('OTP resent successfully')
        setResendTimer(60)
        const timer = setInterval(() => {
          setResendTimer(prev => {
            if (prev <= 1) {
              clearInterval(timer)
              return 0
            }
            return prev - 1
          })
        }, 1000)
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to resend OTP')
    }
  }

  // Resend email verification
  const handleResendEmail = async () => {
    setLoading(true)
    try {
      const response = await axios.post('/api/auth/resend-email-verification', {
        email: formData.email
      })
      setSuccess(response.data.message)
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to resend email')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="container" style={{ maxWidth: '500px', padding: '2rem 0' }}>
      <div className="card">
        <h2 className="text-center mb-4">
          {step === 'email' && 'Create Account'}
          {step === 'email-verify' && 'Verify Email'}
          {step === 'phone' && 'Add Phone Number'}
          {step === 'phone-verify' && 'Verify Phone'}
          {step === 'success' && 'Success!'}
        </h2>

        {/* Progress Indicator */}
        <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '2rem' }}>
          <div style={{ 
            display: 'flex', 
            alignItems: 'center',
            gap: '0.5rem'
          }}>
            <div style={{
              width: '30px',
              height: '30px',
              borderRadius: '50%',
              backgroundColor: ['email', 'email-verify', 'phone', 'phone-verify', 'success'].includes(step) ? '#10b981' : '#e5e7eb',
              color: 'white',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '0.875rem'
            }}>1</div>
            <div style={{ width: '30px', height: '2px', backgroundColor: ['email-verify', 'phone', 'phone-verify', 'success'].includes(step) ? '#10b981' : '#e5e7eb' }}></div>
            <div style={{
              width: '30px',
              height: '30px',
              borderRadius: '50%',
              backgroundColor: ['phone', 'phone-verify', 'success'].includes(step) ? '#10b981' : '#e5e7eb',
              color: 'white',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '0.875rem'
            }}>2</div>
            <div style={{ width: '30px', height: '2px', backgroundColor: ['phone-verify', 'success'].includes(step) ? '#10b981' : '#e5e7eb' }}></div>
            <div style={{
              width: '30px',
              height: '30px',
              borderRadius: '50%',
              backgroundColor: step === 'success' ? '#10b981' : '#e5e7eb',
              color: 'white',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '0.875rem'
            }}>3</div>
          </div>
        </div>

        {/* Error Message */}
        {error && <div className="error-message mb-3">{error}</div>}
        
        {/* Success Message */}
        {success && !error && <div className="success-message mb-3">{success}</div>}

        {/* STEP 1: Email Signup */}
        {step === 'email' && (
          <form onSubmit={handleEmailSubmit}>
            <div className="form-group">
              <label>Full Name *</label>
              <input
                type="text"
                name="name"
                value={formData.name}
                onChange={handleChange}
                placeholder="Enter your full name"
                required
              />
            </div>
            
            <div className="form-group">
              <label>Email *</label>
              <input
                type="email"
                name="email"
                value={formData.email}
                onChange={handleChange}
                placeholder="Enter your email"
                required
              />
            </div>
            
            <div className="form-group">
              <label>Password *</label>
              <input
                type="password"
                name="password"
                value={formData.password}
                onChange={handleChange}
                placeholder="Create a password (min 6 characters)"
                required
              />
            </div>
            
            <div className="form-group">
              <label>Confirm Password *</label>
              <input
                type="password"
                name="confirmPassword"
                value={formData.confirmPassword}
                onChange={handleChange}
                placeholder="Confirm your password"
                required
              />
            </div>
            
            <button type="submit" className="primary" style={{ width: '100%' }} disabled={loading}>
              {loading ? 'Sending...' : 'Continue'}
            </button>
          </form>
        )}

        {/* STEP 2: Email Verification */}
        {step === 'email-verify' && (
          <div style={{ textAlign: 'center' }}>
            <div style={{ 
              fontSize: '4rem', 
              marginBottom: '1rem' 
            }}>📧</div>
            
            <h3 style={{ marginBottom: '1rem' }}>Check your email</h3>
            
            <p style={{ color: '#6b7280', marginBottom: '1.5rem' }}>
              We've sent a verification link to <strong>{formData.email}</strong>
            </p>
            
            <p style={{ color: '#6b7280', marginBottom: '1.5rem', fontSize: '0.875rem' }}>
              Click the link in the email to verify your account. 
              This page will automatically update when verification is complete.
            </p>
            
            <button 
              type="button" 
              onClick={checkVerificationStatus}
              className="secondary"
              style={{ marginBottom: '1rem' }}
            >
              I've verified my email
            </button>
            
            <div style={{ marginTop: '1rem' }}>
              <button 
                type="button" 
                onClick={handleResendEmail}
                disabled={loading}
                style={{ background: 'none', border: 'none', color: '#2563eb', cursor: 'pointer' }}
              >
                {loading ? 'Sending...' : 'Resend verification email'}
              </button>
            </div>
          </div>
        )}

        {/* STEP 3: Add Phone */}
        {step === 'phone' && (
          <form onSubmit={handlePhoneSubmit}>
            <div style={{ 
              textAlign: 'center', 
              marginBottom: '1.5rem',
              padding: '1rem',
              backgroundColor: '#ecfdf5',
              borderRadius: '0.5rem'
            }}>
              <div style={{ fontSize: '2rem', marginBottom: '0.5rem' }}>✅</div>
              <p style={{ color: '#059669', margin: 0 }}>
                Email verified! Now add your phone number.
              </p>
            </div>
            
            <div className="form-group">
              <label>Phone Number *</label>
              <input
                type="tel"
                name="phone"
                value={formData.phone}
                onChange={handleChange}
                placeholder="Enter your phone number (e.g., +1234567890)"
                required
              />
              <small style={{ color: '#6b7280' }}>
                We'll send a verification code to this number
              </small>
            </div>
            
            <button type="submit" className="primary" style={{ width: '100%' }} disabled={loading}>
              {loading ? 'Sending OTP...' : 'Send Verification Code'}
            </button>
          </form>
        )}

        {/* STEP 4: Phone OTP Verification */}
        {step === 'phone-verify' && (
          <form onSubmit={handleOTPVerify}>
            <div style={{ 
              textAlign: 'center', 
              marginBottom: '1.5rem',
              padding: '1rem',
              backgroundColor: '#ecfdf5',
              borderRadius: '0.5rem'
            }}>
              <div style={{ fontSize: '2rem', marginBottom: '0.5rem' }}>📱</div>
              <p style={{ color: '#059669', margin: 0 }}>
                OTP sent to {maskedPhone}
              </p>
            </div>
            
            <div className="form-group">
              <label>Enter OTP *</label>
              <input
                type="text"
                name="otp"
                value={formData.otp}
                onChange={handleChange}
                placeholder="Enter 6-digit OTP"
                maxLength={6}
                style={{ 
                  textAlign: 'center', 
                  fontSize: '1.5rem', 
                  letterSpacing: '0.5rem' 
                }}
                required
              />
            </div>
            
            <button type="submit" className="primary" style={{ width: '100%' }} disabled={loading}>
              {loading ? 'Verifying...' : 'Verify Phone'}
            </button>
            
            <div style={{ textAlign: 'center', marginTop: '1rem' }}>
              {resendTimer > 0 ? (
                <span style={{ color: '#6b7280' }}>
                  Resend OTP in {resendTimer}s
                </span>
              ) : (
                <button 
                  type="button"
                  onClick={handleResendOTP}
                  style={{ background: 'none', border: 'none', color: '#2563eb', cursor: 'pointer' }}
                >
                  Resend OTP
                </button>
              )}
            </div>
          </form>
        )}

        {/* STEP 5: Success */}
        {step === 'success' && (
          <div style={{ textAlign: 'center' }}>
            <div style={{ 
              fontSize: '4rem', 
              marginBottom: '1rem' 
            }}>🎉</div>
            
            <h3 style={{ marginBottom: '1rem', color: '#10b981' }}>
              Account Created Successfully!
            </h3>
            
            <p style={{ color: '#6b7280', marginBottom: '1.5rem' }}>
              Welcome to Punarvoba! Your account has been fully verified.
            </p>
            
            <p style={{ color: '#6b7280', fontSize: '0.875rem' }}>
              Redirecting to login...
            </p>
          </div>
        )}

        {step !== 'email-verify' && step !== 'success' && (
          <p className="text-center mt-3">
            Already have an account? <Link to="/login">Login</Link>
          </p>
        )}
      </div>
    </div>
  )
}

export default Register
