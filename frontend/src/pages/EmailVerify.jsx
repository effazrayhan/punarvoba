import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import axios from 'axios'

const EmailVerify = () => {
  const { token } = useParams()
  const navigate = useNavigate()
  const [status, setStatus] = useState('loading')
  const [message, setMessage] = useState('')

  useEffect(() => {
    const verifyEmail = async () => {
      try {
        const response = await axios.get(`/api/auth/verify-email/${token}`)
        
        if (response.data.success) {
          setStatus('success')
          setMessage(response.data.message)
          
          // Auto-redirect to register after a delay
          setTimeout(() => {
            navigate('/register', { 
              state: { 
                verified: true, 
                userId: response.data.data.userId,
                email: response.data.data.email
              } 
            })
          }, 3000)
        }
      } catch (err) {
        setStatus('error')
        setMessage(err.response?.data?.message || 'Verification failed')
      }
    }

    if (token) {
      verifyEmail()
    }
  }, [token, navigate])

  return (
    <div className="container" style={{ maxWidth: '500px', padding: '4rem 0', textAlign: 'center' }}>
      <div className="card">
        {status === 'loading' && (
          <>
            <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>⏳</div>
            <h2>Verifying your email...</h2>
          </>
        )}

        {status === 'success' && (
          <>
            <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>✅</div>
            <h2 style={{ color: '#10b981', marginBottom: '1rem' }}>Email Verified!</h2>
            <p style={{ color: '#6b7280' }}>{message}</p>
            <p style={{ color: '#6b7280', fontSize: '0.875rem', marginTop: '1rem' }}>
              Redirecting to complete registration...
            </p>
          </>
        )}

        {status === 'error' && (
          <>
            <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>❌</div>
            <h2 style={{ color: '#ef4444', marginBottom: '1rem' }}>Verification Failed</h2>
            <p style={{ color: '#6b7280' }}>{message}</p>
            <button 
              onClick={() => navigate('/register')}
              className="primary"
              style={{ marginTop: '1rem' }}
            >
              Try Again
            </button>
          </>
        )}
      </div>
    </div>
  )
}

export default EmailVerify
