import { useState, useEffect } from 'react'
import axios from 'axios'
import { useAuth } from '../context/AuthContext'

const FinancialSupport = () => {
  const [activeTab, setActiveTab] = useState('donate')
  const [donationInfo, setDonationInfo] = useState(null)
  const [requests, setRequests] = useState([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [formData, setFormData] = useState({
    category: 'Education',
    amount: '',
    reason: ''
  })
  const [documents, setDocuments] = useState([])
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [selectedRequest, setSelectedRequest] = useState(null)
  
  const { user } = useAuth()
  
  // Check if user is admin or leader
  const isLeader = user?.isAdmin || user?.role === 'Leader' || user?.role === 'Admin'

  useEffect(() => {
    if (activeTab === 'donate') {
      fetchDonationInfo()
    } else if (activeTab === 'requests' || activeTab === 'admin') {
      fetchRequests()
    }
  }, [activeTab])

  const fetchDonationInfo = async () => {
    try {
      const response = await axios.get('/api/financial/info')
      setDonationInfo(response.data)
    } catch (error) {
      console.error('Error fetching donation info:', error)
    }
  }

  const fetchRequests = async () => {
    try {
      setLoading(true)
      const response = await axios.get('/api/financial/requests')
      setRequests(response.data)
    } catch (error) {
      console.error('Error fetching requests:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleFileChange = (e) => {
    setDocuments(e.target.files)
  }

  const handleSubmitRequest = async (e) => {
    e.preventDefault()
    setError('')
    setSuccess('')
    setSubmitting(true)

    try {
      const formDataToSend = new FormData()
      formDataToSend.append('category', formData.category)
      formDataToSend.append('amount', formData.amount)
      formDataToSend.append('reason', formData.reason)
      
      for (let i = 0; i < documents.length; i++) {
        formDataToSend.append('proofDocs', documents[i])
      }

      await axios.post('/api/financial/request', formDataToSend, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      })
      
      setSuccess('Request submitted successfully!')
      setShowForm(false)
      setFormData({ category: 'Education', amount: '', reason: '' })
      setDocuments([])
      fetchRequests()
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to submit request')
    } finally {
      setSubmitting(false)
    }
  }

  const handleStatusUpdate = async (requestId, newStatus) => {
    try {
      await axios.patch(`/api/financial/requests/${requestId}/status`, {
        status: newStatus
      })
      fetchRequests()
    } catch (error) {
      console.error('Error updating status:', error)
    }
  }

  const getStatusColor = (status) => {
    switch (status) {
      case 'Pending': return '#f59e0b'
      case 'Approved': return '#10b981'
      case 'Funded': return '#2563eb'
      default: return '#6b7280'
    }
  }

  return (
    <div className="container" style={{ padding: '2rem 0' }}>
      <h2 className="mb-4">Financial Support</h2>
      
      {/* Tab Navigation */}
      <div style={{ display: 'flex', gap: '1rem', marginBottom: '2rem', borderBottom: '1px solid #e5e7eb', paddingBottom: '1rem' }}>
        <button 
          onClick={() => setActiveTab('donate')}
          style={{ 
            background: activeTab === 'donate' ? '#2563eb' : 'transparent',
            color: activeTab === 'donate' ? 'white' : '#2563eb',
            border: '1px solid #2563eb'
          }}
        >
          💰 Donate
        </button>
        <button 
          onClick={() => setActiveTab('request')}
          style={{ 
            background: activeTab === 'request' ? '#2563eb' : 'transparent',
            color: activeTab === 'request' ? 'white' : '#2563eb',
            border: '1px solid #2563eb'
          }}
        >
          📝 Request Help
        </button>
        <button 
          onClick={() => setActiveTab('requests')}
          style={{ 
            background: activeTab === 'requests' ? '#2563eb' : 'transparent',
            color: activeTab === 'requests' ? 'white' : '#2563eb',
            border: '1px solid #2563eb'
          }}
        >
          📋 My Requests
        </button>
        {isLeader && (
          <button 
            onClick={() => setActiveTab('admin')}
            style={{ 
              background: activeTab === 'admin' ? '#7c3aed' : 'transparent',
              color: activeTab === 'admin' ? 'white' : '#7c3aed',
              border: '1px solid #7c3aed'
            }}
          >
            👑 Admin View
          </button>
        )}
      </div>

      {/* Donate Tab */}
      {activeTab === 'donate' && (
        <div className="card">
          <h3 className="mb-3">Make a Donation</h3>
          <p className="mb-4" style={{ color: '#6b7280' }}>
            Your contributions help support alumni in need. Every donation makes a difference.
          </p>
          
          {donationInfo && (
            <div className="grid grid-3">
              <div className="card" style={{ textAlign: 'center' }}>
                <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>📱</div>
                <h4>Bkash</h4>
                <p style={{ fontSize: '1.5rem', fontWeight: 'bold', color: '#2563eb' }}>
                  {donationInfo.bkash.number}
                </p>
                <p style={{ color: '#6b7280' }}>{donationInfo.bkash.type}</p>
                <p className="mt-2" style={{ fontSize: '0.875rem', color: '#6b7280' }}>
                  Send money to this number
                </p>
              </div>
              
              <div className="card" style={{ textAlign: 'center' }}>
                <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>📱</div>
                <h4>Nagad</h4>
                <p style={{ fontSize: '1.5rem', fontWeight: 'bold', color: '#7c3aed' }}>
                  {donationInfo.nagad.number}
                </p>
                <p style={{ color: '#6b7280' }}>{donationInfo.nagad.type}</p>
                <p className="mt-2" style={{ fontSize: '0.875rem', color: '#6b7280' }}>
                  Send money to this number
                </p>
              </div>
              
              <div className="card" style={{ textAlign: 'center' }}>
                <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>🏦</div>
                <h4>Bank Transfer</h4>
                <p style={{ fontWeight: 'bold' }}>{donationInfo.bank.name}</p>
                <p>A/C: {donationInfo.bank.accountNumber}</p>
                <p>Routing: {donationInfo.bank.routingNumber}</p>
                <p>Branch: {donationInfo.bank.branch}</p>
              </div>
            </div>
          )}
          
          <div className="mt-4 p-3" style={{ backgroundColor: '#f3f4f6', borderRadius: '0.5rem' }}>
            <p style={{ fontSize: '0.875rem', color: '#6b7280' }}>
              <strong>Note:</strong> {donationInfo?.note}
            </p>
          </div>
        </div>
      )}

      {/* Request Help Tab */}
      {activeTab === 'request' && (
        <div className="card">
          <h3 className="mb-3">Request Financial Help</h3>
          
          {error && <div className="error-message mb-3">{error}</div>}
          {success && <div className="success-message mb-3">{success}</div>}
          
          {!showForm ? (
            <button className="primary" onClick={() => setShowForm(true)}>
              + New Request
            </button>
          ) : (
            <form onSubmit={handleSubmitRequest}>
              <div className="form-group">
                <label>Category</label>
                <select
                  value={formData.category}
                  onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                  required
                >
                  <option value="Education">Education</option>
                  <option value="Emergency">Emergency</option>
                  <option value="Career">Career</option>
                  <option value="Research">Research</option>
                  <option value="Other">Other</option>
                </select>
              </div>
              
              <div className="form-group">
                <label>Amount Needed (BDT)</label>
                <input
                  type="number"
                  value={formData.amount}
                  onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                  placeholder="Enter amount in BDT"
                  min="1"
                  required
                />
              </div>
              
              <div className="form-group">
                <label>Reason for Request</label>
                <textarea
                  value={formData.reason}
                  onChange={(e) => setFormData({ ...formData, reason: e.target.value })}
                  placeholder="Describe your situation and why you need financial help..."
                  rows="4"
                  required
                />
              </div>
              
              <div className="form-group">
                <label>Proof Documents (Max 5 files)</label>
                <input
                  type="file"
                  onChange={handleFileChange}
                  multiple
                  accept="image/*,.pdf"
                />
                <p style={{ fontSize: '0.875rem', color: '#6b7280', marginTop: '0.25rem' }}>
                  Upload relevant documents (medical bills, admission letters, etc.)
                </p>
              </div>
              
              <div style={{ display: 'flex', gap: '1rem' }}>
                <button type="submit" className="primary" disabled={submitting}>
                  {submitting ? 'Submitting...' : 'Submit Request'}
                </button>
                <button 
                  type="button" 
                  className="secondary" 
                  onClick={() => { setShowForm(false); setError(''); setSuccess(''); }}
                >
                  Cancel
                </button>
              </div>
            </form>
          )}
        </div>
      )}

      {/* My Requests Tab */}
      {activeTab === 'requests' && (
        <div>
          <h3 className="mb-3">My Requests</h3>
          
          {loading ? (
            <p>Loading...</p>
          ) : requests.length === 0 ? (
            <div className="card text-center">
              <p>No requests yet.</p>
            </div>
          ) : (
            <div className="grid grid-2">
              {requests.map(req => (
                <div key={req._id} className="card">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <div>
                      <h3 style={{ textTransform: 'capitalize' }}>{req.category}</h3>
                      <p style={{ fontSize: '1.5rem', fontWeight: 'bold', color: '#2563eb' }}>
                        ৳{req.amount.toLocaleString()}
                      </p>
                    </div>
                    <span style={{
                      backgroundColor: getStatusColor(req.status),
                      color: 'white',
                      padding: '0.25rem 0.75rem',
                      borderRadius: '1rem',
                      fontSize: '0.875rem'
                    }}>
                      {req.status}
                    </span>
                  </div>
                  
                  <p style={{ marginTop: '1rem', color: '#6b7280' }}>{req.reason}</p>
                  
                  {req.proofDocs && req.proofDocs.length > 0 && (
                    <div className="mt-2">
                      <p style={{ fontSize: '0.875rem', color: '#6b7280' }}>
                        Documents attached: {req.proofDocs.length}
                      </p>
                    </div>
                  )}
                  
                  <div style={{ marginTop: '1rem', fontSize: '0.875rem', color: '#6b7280' }}>
                    <p>Submitted: {new Date(req.createdAt).toLocaleDateString()}</p>
                    {req.reviewDate && (
                      <p>Reviewed: {new Date(req.reviewDate).toLocaleDateString()}</p>
                    )}
                    {req.reviewNotes && (
                      <p><strong>Notes:</strong> {req.reviewNotes}</p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Admin View Tab */}
      {activeTab === 'admin' && isLeader && (
        <div>
          <h3 className="mb-3">Admin - Financial Requests</h3>
          
          {loading ? (
            <p>Loading...</p>
          ) : requests.length === 0 ? (
            <div className="card text-center">
              <p>No requests to review.</p>
            </div>
          ) : (
            <div className="grid">
              {requests.map(req => (
                <div key={req._id} className="card">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1rem' }}>
                    <div>
                      <h3 style={{ textTransform: 'capitalize' }}>{req.category}</h3>
                      <p style={{ fontSize: '1.5rem', fontWeight: 'bold', color: '#2563eb' }}>
                        ৳{req.amount.toLocaleString()}
                      </p>
                      <p style={{ color: '#6b7280' }}>
                        By: {req.requester?.name} ({req.requester?.email})
                      </p>
                      <p style={{ fontSize: '0.875rem', color: '#6b7280' }}>
                        Phone: {req.requester?.phone}
                        {req.requester?.graduationYear && ` | Class of ${req.requester.graduationYear}`}
                      </p>
                    </div>
                    <span style={{
                      backgroundColor: getStatusColor(req.status),
                      color: 'white',
                      padding: '0.25rem 0.75rem',
                      borderRadius: '1rem',
                      fontSize: '0.875rem'
                    }}>
                      {req.status}
                    </span>
                  </div>
                  
                  <div className="mb-3">
                    <strong>Reason:</strong>
                    <p style={{ color: '#6b7280' }}>{req.reason}</p>
                  </div>
                  
                  {req.proofDocs && req.proofDocs.length > 0 && (
                    <div className="mb-3">
                      <strong>Attached Documents:</strong>
                      <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginTop: '0.5rem' }}>
                        {req.proofDocs.map((doc, index) => (
                          <a 
                            key={index}
                            href={doc}
                            target="_blank"
                            rel="noopener noreferrer"
                            style={{
                              display: 'inline-block',
                              padding: '0.5rem 1rem',
                              backgroundColor: '#e5e7eb',
                              borderRadius: '0.25rem',
                              fontSize: '0.875rem'
                            }}
                          >
                            📎 Document {index + 1}
                          </a>
                        ))}
                      </div>
                    </div>
                  )}
                  
                  <div style={{ display: 'flex', gap: '0.5rem', marginTop: '1rem', paddingTop: '1rem', borderTop: '1px solid #e5e7eb' }}>
                    {req.status === 'Pending' && (
                      <button 
                        onClick={() => handleStatusUpdate(req._id, 'Approved')}
                        style={{ backgroundColor: '#10b981', color: 'white' }}
                      >
                        ✓ Approve
                      </button>
                    )}
                    {req.status === 'Approved' && (
                      <button 
                        onClick={() => handleStatusUpdate(req._id, 'Funded')}
                        style={{ backgroundColor: '#2563eb', color: 'white' }}
                      >
                        💰 Mark as Funded
                      </button>
                    )}
                    {req.status === 'Pending' && (
                      <button 
                        onClick={() => handleStatusUpdate(req._id, 'Rejected')}
                        style={{ backgroundColor: '#ef4444', color: 'white' }}
                      >
                        ✗ Reject
                      </button>
                    )}
                  </div>
                  
                  <div style={{ marginTop: '1rem', fontSize: '0.875rem', color: '#6b7280' }}>
                    <p>Submitted: {new Date(req.createdAt).toLocaleDateString()}</p>
                    {req.reviewDate && (
                      <p>Reviewed by: {req.reviewedBy?.name || 'Admin'}</p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}

export default FinancialSupport
