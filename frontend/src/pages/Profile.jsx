import { useState, useEffect } from 'react'
import { useAuth } from '../context/AuthContext'
import axios from 'axios'
import FaceRegistration from '../components/FaceRegistration'

const Profile = () => {
  const { user, updateUser } = useAuth()
  const [editing, setEditing] = useState(false)
  const [showFaceRegistration, setShowFaceRegistration] = useState(false)
  const [hasFaceDescriptor, setHasFaceDescriptor] = useState(false)
  const [formData, setFormData] = useState({
    name: user?.name || '',
    email: user?.email || '',
    phone: user?.phone || '',
    graduationYear: user?.graduationYear || '',
    department: user?.department || '',
    currentPosition: user?.currentPosition || '',
    company: user?.company || ''
  })

  useEffect(() => {
    checkFaceStatus()
  }, [user])

  const checkFaceStatus = async () => {
    if (!user?._id) return
    
    try {
      const response = await axios.get('/api/users/me/face-status')
      setHasFaceDescriptor(response.data.hasFaceDescriptor)
    } catch (err) {
      console.error('Error checking face status:', err)
    }
  }

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value })
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    updateUser({ ...user, ...formData })
    setEditing(false)
  }

  const handleFaceRegistrationComplete = () => {
    setHasFaceDescriptor(true)
    setShowFaceRegistration(false)
    checkFaceStatus()
  }

  return (
    <div className="container" style={{ maxWidth: '600px', padding: '2rem 0' }}>
      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
          <h2>Profile</h2>
          <button 
            className={editing ? 'secondary' : 'primary'}
            onClick={() => setEditing(!editing)}
          >
            {editing ? 'Cancel' : 'Edit Profile'}
          </button>
        </div>

        <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
          <div style={{ 
            width: '100px', 
            height: '100px', 
            borderRadius: '50%', 
            backgroundColor: '#e5e7eb',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '3rem',
            fontWeight: 'bold',
            color: '#6b7280',
            margin: '0 auto 1rem',
            overflow: 'hidden'
          }}>
            {user?.profileImage ? (
              <img 
                src={user.profileImage} 
                alt={user.name} 
                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
              />
            ) : (
              user?.name?.charAt(0).toUpperCase()
            )}
          </div>
          <h3>{user?.name}</h3>
          <p style={{ color: '#6b7280' }}>{user?.email}</p>
        </div>

        {/* Face Recognition Status */}
        <div style={{ 
          marginBottom: '2rem', 
          padding: '1rem', 
          backgroundColor: hasFaceDescriptor ? '#d1fae5' : '#fef3c7',
          borderRadius: '0.5rem'
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <strong>Face Recognition:</strong>{' '}
              {hasFaceDescriptor ? (
                <span style={{ color: '#059669' }}>✓ Registered</span>
              ) : (
                <span style={{ color: '#92400e' }}>Not registered</span>
              )}
            </div>
            <button 
              onClick={() => setShowFaceRegistration(!showFaceRegistration)}
              style={{
                backgroundColor: hasFaceDescriptor ? '#059669' : '#2563eb',
                color: 'white',
                padding: '0.5rem 1rem',
                border: 'none',
                borderRadius: '0.375rem',
                cursor: 'pointer'
              }}
            >
              {hasFaceDescriptor ? 'Update Face' : 'Register Face'}
            </button>
          </div>
          
          {!hasFaceDescriptor && (
            <p style={{ fontSize: '0.875rem', color: '#92400e', marginTop: '0.5rem' }}>
              Register your face to enable photo discovery. We'll find photos of you in event galleries.
            </p>
          )}
        </div>

        {/* Face Registration Component */}
        {showFaceRegistration && (
          <div style={{ marginBottom: '2rem' }}>
            <FaceRegistration 
              userId={user?._id} 
              onComplete={handleFaceRegistrationComplete}
            />
          </div>
        )}

        {editing ? (
          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label>Full Name</label>
              <input
                type="text"
                name="name"
                value={formData.name}
                onChange={handleChange}
              />
            </div>
            
            <div className="form-group">
              <label>Email</label>
              <input
                type="email"
                name="email"
                value={formData.email}
                onChange={handleChange}
              />
            </div>
            
            <div className="form-group">
              <label>Phone Number</label>
              <input
                type="tel"
                name="phone"
                value={formData.phone}
                onChange={handleChange}
              />
            </div>
            
            <div className="form-group">
              <label>Graduation Year</label>
              <input
                type="number"
                name="graduationYear"
                value={formData.graduationYear}
                onChange={handleChange}
              />
            </div>
            
            <div className="form-group">
              <label>Department</label>
              <input
                type="text"
                name="department"
                value={formData.department}
                onChange={handleChange}
              />
            </div>
            
            <div className="form-group">
              <label>Current Position</label>
              <input
                type="text"
                name="currentPosition"
                value={formData.currentPosition}
                onChange={handleChange}
              />
            </div>
            
            <div className="form-group">
              <label>Company</label>
              <input
                type="text"
                name="company"
                value={formData.company}
                onChange={handleChange}
              />
            </div>
            
            <button type="submit" className="primary" style={{ width: '100%' }}>
              Save Changes
            </button>
          </form>
        ) : (
          <div>
            <div style={{ marginBottom: '1rem' }}>
              <strong>Phone:</strong> {user?.phone || 'Not set'}
            </div>
            <div style={{ marginBottom: '1rem' }}>
              <strong>Graduation Year:</strong> {user?.graduationYear || 'Not set'}
            </div>
            <div style={{ marginBottom: '1rem' }}>
              <strong>Department:</strong> {user?.department || 'Not set'}
            </div>
            <div style={{ marginBottom: '1rem' }}>
              <strong>Current Position:</strong> {user?.currentPosition || 'Not set'}
            </div>
            <div style={{ marginBottom: '1rem' }}>
              <strong>Company:</strong> {user?.company || 'Not set'}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

export default Profile
