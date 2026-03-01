import { useState, useRef, useEffect } from 'react'
import * as faceapi from 'face-api.js'
import axios from 'axios'

const FaceRegistration = ({ userId, onComplete }) => {
  const [loading, setLoading] = useState(true)
  const [modelsLoaded, setModelsLoaded] = useState(false)
  const [imageSrc, setImageSrc] = useState(null)
  const [processing, setProcessing] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [detection, setDetection] = useState(null)
  
  const imageRef = useRef(null)
  const canvasRef = useRef(null)

  // Load face-api models
  useEffect(() => {
    const loadModels = async () => {
      try {
        const MODEL_URL = '/models'
        
        await Promise.all([
          faceapi.nets.tinyFaceDetector.loadFromUri(MODEL_URL),
          faceapi.nets.faceLandmark68Net.loadFromUri(MODEL_URL),
          faceapi.nets.faceRecognitionNet.loadFromUri(MODEL_URL)
        ])
        
        setModelsLoaded(true)
        setLoading(false)
      } catch (err) {
        console.error('Error loading models:', err)
        // Try loading from CDN as fallback
        try {
          await faceapi.nets.tinyFaceDetector.loadFromUri('https://justadudewhohacks.github.io/face-api.js/models')
          await faceapi.nets.faceLandmark68Net.loadFromUri('https://justadudewhohacks.github.io/face-api.js/models')
          await faceapi.nets.faceRecognitionNet.loadFromUri('https://justadudewhohacks.github.io/face-api.js/models')
          setModelsLoaded(true)
          setLoading(false)
        } catch (e) {
          setError('Failed to load face detection models. Please refresh the page.')
          setLoading(false)
        }
      }
    }

    loadModels()
  }, [])

  const handleImageUpload = (e) => {
    const file = e.target.files[0]
    if (!file) return

    const reader = new FileReader()
    reader.onload = (event) => {
      setImageSrc(event.target.result)
      setError('')
      setSuccess('')
      setDetection(null)
    }
    reader.readAsDataURL(file)
  }

  const detectFace = async () => {
    if (!imageRef.current || !modelsLoaded) return

    setProcessing(true)
    setError('')

    try {
      // Detect face with landmarks and descriptor
      const detection = await faceapi
        .detectSingleFace(imageRef.current, new faceapi.TinyFaceDetectorOptions())
        .withFaceLandmarks()
        .withFaceDescriptor()

      if (!detection) {
        setError('No face detected. Please upload a clear photo of your face.')
        setProcessing(false)
        return
      }

      setDetection(detection)

      // Draw detection on canvas
      const canvas = canvasRef.current
      const displaySize = { 
        width: imageRef.current.width, 
        height: imageRef.current.height 
      }
      faceapi.matchCanvas(canvas, displaySize)
      
      const ctx = canvas.getContext('2d')
      ctx.clearRect(0, 0, canvas.width, canvas.height)
      
      // Draw face box
      const box = detection.detection.box
      ctx.strokeStyle = '#10b981'
      ctx.lineWidth = 3
      ctx.strokeRect(box.x, box.y, box.width, box.height)
      
      // Draw landmarks
      const landmarks = detection.landmarks
      ctx.fillStyle = '#10b981'
      
      // Draw eye positions
      landmarks.getLeftEye().forEach(point => {
        ctx.beginPath()
        ctx.arc(point.x, point.y, 3, 0, 2 * Math.PI)
        ctx.fill()
      })
      
      landmarks.getRightEye().forEach(point => {
        ctx.beginPath()
        ctx.arc(point.x, point.y, 3, 0, 2 * Math.PI)
        ctx.fill()
      })

      // Draw nose
      landmarks.getNose().forEach(point => {
        ctx.beginPath()
        ctx.arc(point.x, point.y, 2, 0, 2 * Math.PI)
        ctx.fill()
      })

      setProcessing(false)
    } catch (err) {
      console.error('Error detecting face:', err)
      setError('Error processing image. Please try another photo.')
      setProcessing(false)
    }
  }

  const saveFaceDescriptor = async () => {
    if (!detection) return

    setProcessing(true)
    setError('')

    try {
      // Convert descriptor to regular array (128 floats)
      const faceDescriptor = Array.from(detection.descriptor)
      
      // Save to backend
      const response = await axios.post('/api/users/face-descriptor', {
        faceDescriptor,
        profileImage: imageSrc
      })

      if (response.data.success) {
        setSuccess('Face registered successfully!')
        if (onComplete) {
          onComplete()
        }
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save face descriptor')
    } finally {
      setProcessing(false)
    }
  }

  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: '2rem' }}>
        <p>Loading face detection models...</p>
      </div>
    )
  }

  return (
    <div className="card">
      <h3 style={{ marginBottom: '1rem' }}>📸 Face Registration</h3>
      
      <p style={{ color: '#6b7280', marginBottom: '1.5rem' }}>
        Upload a clear photo of your face to enable photo discovery.
        The system will detect your face and create a unique descriptor.
      </p>

      {error && <div className="error-message mb-3">{error}</div>}
      {success && <div className="success-message mb-3">{success}</div>}

      <div style={{ marginBottom: '1.5rem' }}>
        <input
          type="file"
          accept="image/*"
          onChange={handleImageUpload}
          style={{ marginBottom: '1rem' }}
        />
      </div>

      {imageSrc && (
        <div style={{ position: 'relative', marginBottom: '1.5rem' }}>
          <img
            ref={imageRef}
            src={imageSrc}
            alt="Preview"
            style={{ 
              maxWidth: '100%', 
              maxHeight: '300px',
              display: 'block',
              margin: '0 auto'
            }}
            onLoad={detectFace}
          />
          <canvas
            ref={canvasRef}
            style={{
              position: 'absolute',
              top: 0,
              left: 0,
              width: '100%',
              height: '100%',
              pointerEvents: 'none'
            }}
          />
        </div>
      )}

      <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center' }}>
        {detection && !success && (
          <button
            onClick={saveFaceDescriptor}
            className="primary"
            disabled={processing}
          >
            {processing ? 'Saving...' : 'Save Face Descriptor'}
          </button>
        )}
        
        {!detection && imageSrc && (
          <p style={{ color: '#6b7280', fontSize: '0.875rem' }}>
            Click on the image to detect your face
          </p>
        )}
      </div>

      <div style={{ marginTop: '1.5rem', fontSize: '0.875rem', color: '#6b7280' }}>
        <h4 style={{ marginBottom: '0.5rem' }}>Tips for a good photo:</h4>
        <ul style={{ paddingLeft: '1.5rem' }}>
          <li>Use a well-lit photo</li>
          <li>Face the camera directly</li>
          <li>Remove glasses or hats if possible</li>
          <li>Use a recent photo that looks like you</li>
          <li>Single face in the photo works best</li>
        </ul>
      </div>
    </div>
  )
}

export default FaceRegistration
