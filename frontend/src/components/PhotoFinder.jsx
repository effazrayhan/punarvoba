import { useState, useEffect, useRef } from 'react'
import * as faceapi from 'face-api.js'
import axios from 'axios'

const PhotoFinder = ({ onClose }) => {
  const [loading, setLoading] = useState(true)
  const [modelsLoaded, setModelsLoaded] = useState(false)
  const [scanning, setScanning] = useState(false)
  const [progress, setProgress] = useState(0)
  const [matches, setMatches] = useState([])
  const [error, setError] = useState('')
  const [eventPhotos, setEventPhotos] = useState([])
  const [userDescriptor, setUserDescriptor] = useState(null)
  const [hasFaceDescriptor, setHasFaceDescriptor] = useState(false)
  const [currentPhotoIndex, setCurrentPhotoIndex] = useState(0)
  
  const imageRefs = useRef({})

  // Load face-api models and fetch data
  useEffect(() => {
    const initialize = async () => {
      try {
        // Load models from CDN
        await Promise.all([
          faceapi.nets.tinyFaceDetector.loadFromUri('https://justadudewhohacks.github.io/face-api.js/models'),
          faceapi.nets.faceLandmark68Net.loadFromUri('https://justadudewhohacks.github.io/face-api.js/models'),
          faceapi.nets.faceRecognitionNet.loadFromUri('https://justadudewhohacks.github.io/face-api.js/models')
        ])
        
        setModelsLoaded(true)
        
        // Check if user has face descriptor
        const statusResponse = await axios.get('/api/users/me/face-status')
        setHasFaceDescriptor(statusResponse.data.hasFaceDescriptor)
        
        if (!statusResponse.data.hasFaceDescriptor) {
          setError('Please register your face first in your Profile page')
          setLoading(false)
          return
        }
        
        // Fetch user's face descriptor
        const userResponse = await axios.get(`/api/users/me/face-descriptor`)
        setUserDescriptor(new faceapi.LabeledFaceDescriptors(
          userResponse.data.name,
          [new Float32Array(userResponse.data.faceDescriptor)]
        ))
        
        // Fetch all past events with photos
        const eventsResponse = await axios.get('/api/events/past')
        const pastEvents = eventsResponse.data
        
        // Collect all photos from all events
        const allPhotos = []
        for (const event of pastEvents) {
          if (event.photos && event.photos.length > 0) {
            for (const photo of event.photos) {
              allPhotos.push({
                url: photo,
                eventTitle: event.title,
                eventId: event._id
              })
            }
          }
        }
        
        setEventPhotos(allPhotos)
        setLoading(false)
      } catch (err) {
        console.error('Error initializing:', err)
        setError('Failed to initialize face recognition. Please try again.')
        setLoading(false)
      }
    }

    initialize()
  }, [])

  const scanPhotos = async () => {
    if (!modelsLoaded || !userDescriptor || eventPhotos.length === 0) return

    setScanning(true)
    setProgress(0)
    setMatches([])
    setError('')
    setCurrentPhotoIndex(0)

    try {
      // Create face matcher with user's descriptor
      const faceMatcher = new faceapi.FaceMatcher([userDescriptor], 0.6)
      
      const foundMatches = []
      
      // Process each photo
      for (let i = 0; i < eventPhotos.length; i++) {
        const photoData = eventPhotos[i]
        
        try {
          // Load image
          const img = imageRefs.current[photoData.url]
          if (!img || !img.complete) continue

          // Detect faces
          const detection = await faceapi
            .detectSingleFace(img, new faceapi.TinyFaceDetectorOptions())
            .withFaceLandmarks()
            .withFaceDescriptor()

          if (detection) {
            // Compare with user's descriptor
            const match = faceMatcher.findBestMatch(detection.descriptor)
            
            if (match.label === userDescriptor.label && match.distance < 0.6) {
              foundMatches.push({
                photoUrl: photoData.url,
                eventTitle: photoData.eventTitle,
                confidence: (1 - match.distance) * 100,
                boundingBox: detection.detection.box
              })
            }
          }
        } catch (e) {
          console.error(`Error processing photo ${i}:`, e)
        }

        // Update progress
        setCurrentPhotoIndex(i + 1)
        setProgress(Math.round(((i + 1) / eventPhotos.length) * 100))
      }

      setMatches(foundMatches)
      setScanning(false)
    } catch (err) {
      console.error('Error scanning photos:', err)
      setError('Failed to scan photos. Please try again.')
      setScanning(false)
    }
  }

  if (loading) {
    return (
      <div style={{ 
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: 'rgba(0, 0, 0, 0.9)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 1000
      }}>
        <div style={{ backgroundColor: 'white', padding: '3rem', borderRadius: '0.5rem', textAlign: 'center' }}>
          <p>Loading face recognition models and fetching photos...</p>
        </div>
      </div>
    )
  }

  return (
    <div style={{
      position: 'fixed',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      backgroundColor: 'rgba(0, 0, 0, 0.9)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 1000,
      padding: '2rem'
    }}>
      <div style={{
        backgroundColor: 'white',
        borderRadius: '0.5rem',
        maxWidth: '800px',
        width: '100%',
        maxHeight: '90vh',
        overflow: 'auto'
      }}>
        {/* Header */}
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          padding: '1.5rem',
          borderBottom: '1px solid #e5e7eb'
        }}>
          <h3>🔍 Find My Photos</h3>
          <button
            onClick={onClose}
            style={{
              background: 'none',
              border: 'none',
              fontSize: '1.5rem',
              cursor: 'pointer'
            }}
          >
            ×
          </button>
        </div>

        {/* Content */}
        <div style={{ padding: '1.5rem' }}>
          {error && <div className="error-message mb-3">{error}</div>}

          {!scanning && matches.length === 0 && (
            <div style={{ textAlign: 'center', padding: '2rem' }}>
              <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>📸</div>
              <p style={{ marginBottom: '1rem' }}>
                We'll scan <strong>{eventPhotos.length}</strong> photos from past events to find ones with you in them.
              </p>
              
              <button
                onClick={scanPhotos}
                className="primary"
                disabled={eventPhotos.length === 0}
              >
                Start Scanning
              </button>
              
              {eventPhotos.length === 0 && (
                <p style={{ color: '#6b7280', marginTop: '1rem' }}>
                  No photos found in past events yet.
                </p>
              )}
            </div>
          )}

          {scanning && (
            <div style={{ textAlign: 'center', padding: '2rem' }}>
              <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>🔄</div>
              <p style={{ marginBottom: '1rem' }}>Scanning photos...</p>
              
              {/* Progress bar */}
              <div style={{
                width: '100%',
                height: '20px',
                backgroundColor: '#e5e7eb',
                borderRadius: '1rem',
                overflow: 'hidden',
                marginBottom: '1rem'
              }}>
                <div style={{
                  width: `${progress}%`,
                  height: '100%',
                  backgroundColor: '#7c3aed',
                  transition: 'width 0.3s'
                }} />
              </div>
              
              <p style={{ color: '#6b7280', fontSize: '0.875rem' }}>
                {progress}% complete ({currentPhotoIndex}/{eventPhotos.length} photos scanned, {matches.length} matches found)
              </p>
            </div>
          )}

          {/* Results */}
          {!scanning && matches.length > 0 && (
            <div>
              <h4 style={{ marginBottom: '1rem' }}>
                Found {matches.length} photo{matches.length !== 1 ? 's' : ''} with you!
              </h4>
              
              <div style={{ 
                display: 'grid', 
                gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))',
                gap: '1rem'
              }}>
                {matches.map((match, index) => (
                  <div key={index} style={{ position: 'relative' }}>
                    <img
                      ref={el => imageRefs.current[match.photoUrl] = el}
                      src={match.photoUrl}
                      alt={`Match ${index + 1}`}
                      style={{
                        width: '100%',
                        height: '150px',
                        objectFit: 'cover',
                        borderRadius: '0.5rem'
                      }}
                    />
                    <div style={{
                      position: 'absolute',
                      bottom: '0.5rem',
                      left: '0.5rem',
                      right: '0.5rem',
                      backgroundColor: 'rgba(0, 0, 0, 0.7)',
                      color: 'white',
                      padding: '0.25rem 0.5rem',
                      borderRadius: '0.25rem',
                      fontSize: '0.75rem'
                    }}>
                      <div>{match.confidence.toFixed(0)}% match</div>
                      <div style={{ fontSize: '0.65rem', opacity: 0.8 }}>{match.eventTitle}</div>
                    </div>
                  </div>
                ))}
              </div>

              <button
                onClick={scanPhotos}
                className="secondary"
                style={{ marginTop: '1.5rem' }}
              >
                Scan Again
              </button>
            </div>
          )}

          {/* Hidden images for processing */}
          <div style={{ display: 'none' }}>
            {eventPhotos.map((photoData, index) => (
              <img
                key={index}
                ref={el => imageRefs.current[photoData.url] = el}
                src={photoData.url}
                alt=""
                crossOrigin="anonymous"
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

export default PhotoFinder
