import { useState, useEffect } from 'react'
import axios from 'axios'
import { useAuth } from '../context/AuthContext'

const Photos = () => {
  const [photos, setPhotos] = useState([])
  const [loading, setLoading] = useState(true)
  const { isAuthenticated } = useAuth()

  useEffect(() => {
    fetchPhotos()
  }, [])

  const fetchPhotos = async () => {
    try {
      const response = await axios.get('/api/photos')
      setPhotos(response.data)
    } catch (error) {
      console.error('Error fetching photos:', error)
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return <div className="container p-4 text-center">Loading photos...</div>
  }

  return (
    <div className="container" style={{ padding: '2rem 0' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
        <h2>Photo Gallery</h2>
        {isAuthenticated && (
          <button className="primary">Upload Photo</button>
        )}
      </div>
      
      {photos.length === 0 ? (
        <div className="card text-center">
          <p>No photos yet. Be the first to upload!</p>
        </div>
      ) : (
        <div className="grid grid-3">
          {photos.map(photo => (
            <div key={photo._id} className="card" style={{ padding: 0, overflow: 'hidden' }}>
              <img 
                src={photo.imageUrl} 
                alt={photo.title || 'Photo'} 
                style={{ width: '100%', height: '200px', objectFit: 'cover' }}
              />
              <div style={{ padding: '1rem' }}>
                {photo.title && <h3>{photo.title}</h3>}
                {photo.description && <p style={{ color: '#6b7280' }}>{photo.description}</p>}
                {photo.user && (
                  <p style={{ fontSize: '0.875rem', color: '#6b7280', marginTop: '0.5rem' }}>
                    By: {photo.user.name}
                  </p>
                )}
                {photo.tags && photo.tags.length > 0 && (
                  <div style={{ marginTop: '0.5rem' }}>
                    <span style={{ fontSize: '0.875rem', color: '#6b7280' }}>Tagged: </span>
                    {photo.tags.map(tag => (
                      <span key={tag._id} style={{ 
                        display: 'inline-block', 
                        backgroundColor: '#e5e7eb', 
                        padding: '0.125rem 0.5rem', 
                        borderRadius: '1rem',
                        fontSize: '0.75rem',
                        marginLeft: '0.25rem'
                      }}>
                        {tag.name}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

export default Photos
