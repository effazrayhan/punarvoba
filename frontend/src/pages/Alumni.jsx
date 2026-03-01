import { useState, useEffect } from 'react'
import axios from 'axios'
import { useAuth } from '../context/AuthContext'

const Alumni = () => {
  const [alumni, setAlumni] = useState([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const { user, isAuthenticated } = useAuth()

  useEffect(() => {
    fetchAlumni()
  }, [])

  const fetchAlumni = async () => {
    try {
      const token = localStorage.getItem('token');
      const config = token ? { headers: { Authorization: `Bearer ${token}` } } : {};
      const response = await axios.get('/api/users', config)
      setAlumni(response.data)
    } catch (error) {
      console.error('Error fetching alumni:', error)
    } finally {
      setLoading(false)
    }
  }

  const filteredAlumni = alumni.filter(a => 
    a.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (a.department && a.department.toLowerCase().includes(searchTerm.toLowerCase())) ||
    (a.currentPosition && a.currentPosition.toLowerCase().includes(searchTerm.toLowerCase()))
  )

  if (loading) {
    return <div className="container p-4 text-center">Loading alumni...</div>
  }

  return (
    <div className="container" style={{ padding: '2rem 0' }}>
      <h2 className="mb-4">Alumni Directory</h2>
      
      <div className="form-group mb-4">
        <input
          type="text"
          placeholder="Search by name, department, or position..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
      </div>
      
      {filteredAlumni.length === 0 ? (
        <p className="text-center">No alumni found</p>
      ) : (
        <div className="grid grid-3">
          {filteredAlumni.map(alum => (
            <div key={alum._id} className="card">
              <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '1rem' }}>
                <div style={{ 
                  width: '60px', 
                  height: '60px', 
                  borderRadius: '50%', 
                  backgroundColor: '#e5e7eb',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '1.5rem',
                  fontWeight: 'bold',
                  color: '#6b7280'
                }}>
                  {alum.profileImage ? (
                    <img src={alum.profileImage} alt={alum.name} style={{ width: '100%', height: '100%', borderRadius: '50%' }} />
                  ) : (
                    alum.name.charAt(0).toUpperCase()
                  )}
                </div>
                <div>
                  <h3 style={{ margin: 0 }}>{alum.name}</h3>
                  {alum.graduationYear && <p style={{ color: '#6b7280', margin: 0 }}>Class of {alum.graduationYear}</p>}
                </div>
              </div>
              
              {alum.department && <p><strong>Department:</strong> {alum.department}</p>}
              {alum.currentPosition && <p><strong>Position:</strong> {alum.currentPosition}</p>}
              {alum.company && <p><strong>Company:</strong> {alum.company}</p>}
              {isAuthenticated && alum.email && (
                <p><strong>Contact:</strong> {alum.email}</p>
              )}
              {!isAuthenticated && (
                <p><em>Login to view contact info</em></p>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

export default Alumni
