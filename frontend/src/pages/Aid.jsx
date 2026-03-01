import { useState, useEffect } from 'react'
import axios from 'axios'
import { useAuth } from '../context/AuthContext'

const Aid = () => {
  const [applications, setApplications] = useState([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [formData, setFormData] = useState({
    grantType: 'education',
    amount: '',
    description: ''
  })
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const { user } = useAuth()

  useEffect(() => {
    fetchApplications()
  }, [])

  const fetchApplications = async () => {
    try {
      const response = await axios.get('/api/aid/applications')
      setApplications(response.data)
    } catch (error) {
      console.error('Error fetching applications:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setSubmitting(true)

    try {
      await axios.post('/api/aid/apply', {
        ...formData,
        amount: parseFloat(formData.amount)
      })
      setShowForm(false)
      setFormData({ grantType: 'education', amount: '', description: '' })
      fetchApplications()
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to submit application')
    } finally {
      setSubmitting(false)
    }
  }

  const getStatusColor = (status) => {
    switch (status) {
      case 'pending': return '#f59e0b'
      case 'approved': return '#10b981'
      case 'rejected': return '#ef4444'
      case 'disbursed': return '#2563eb'
      default: return '#6b7280'
    }
  }

  if (loading) {
    return <div className="container p-4 text-center">Loading...</div>
  }

  return (
    <div className="container" style={{ padding: '2rem 0' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
        <h2>Financial Aid</h2>
        <button className="primary" onClick={() => setShowForm(!showForm)}>
          {showForm ? 'Cancel' : 'Apply for Aid'}
        </button>
      </div>

      {showForm && (
        <div className="card mb-4">
          <h3 className="mb-3">New Application</h3>
          {error && <div className="error-message mb-3">{error}</div>}
          
          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label>Grant Type</label>
              <select
                value={formData.grantType}
                onChange={(e) => setFormData({ ...formData, grantType: e.target.value })}
              >
                <option value="education">Education</option>
                <option value="emergency">Emergency</option>
                <option value="career">Career Development</option>
                <option value="research">Research</option>
              </select>
            </div>
            
            <div className="form-group">
              <label>Amount Requested ($)</label>
              <input
                type="number"
                value={formData.amount}
                onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                placeholder="Enter amount"
                min="1"
                required
              />
            </div>
            
            <div className="form-group">
              <label>Description</label>
              <textarea
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="Describe your need for financial aid..."
                rows="4"
                required
              />
            </div>
            
            <button type="submit" className="primary" disabled={submitting}>
              {submitting ? 'Submitting...' : 'Submit Application'}
            </button>
          </form>
        </div>
      )}

      <h3 className="mb-3">Your Applications</h3>
      
      {applications.length === 0 ? (
        <div className="card text-center">
          <p>No applications yet.</p>
        </div>
      ) : (
        <div className="grid grid-2">
          {applications.map(app => (
            <div key={app._id} className="card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div>
                  <h3 style={{ textTransform: 'capitalize' }}>{app.grantType} Grant</h3>
                  <p style={{ fontSize: '1.5rem', fontWeight: 'bold', color: '#2563eb' }}>
                    ${app.amount.toLocaleString()}
                  </p>
                </div>
                <span style={{
                  backgroundColor: getStatusColor(app.status),
                  color: 'white',
                  padding: '0.25rem 0.75rem',
                  borderRadius: '1rem',
                  fontSize: '0.875rem',
                  textTransform: 'capitalize'
                }}>
                  {app.status}
                </span>
              </div>
              
              <p style={{ marginTop: '1rem', color: '#6b7280' }}>{app.description}</p>
              
              <div style={{ marginTop: '1rem', fontSize: '0.875rem', color: '#6b7280' }}>
                <p>Submitted: {new Date(app.createdAt).toLocaleDateString()}</p>
                {app.reviewDate && (
                  <p>Reviewed: {new Date(app.reviewDate).toLocaleDateString()}</p>
                )}
                {app.reviewNotes && (
                  <p><strong>Notes:</strong> {app.reviewNotes}</p>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

export default Aid
