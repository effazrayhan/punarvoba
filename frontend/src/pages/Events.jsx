import { useState, useEffect } from 'react'
import axios from 'axios'
import { useAuth } from '../context/AuthContext'
import PhotoFinder from '../components/PhotoFinder'

const Events = () => {
  const [events, setEvents] = useState([])
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState('upcoming') // 'upcoming' or 'past'
  const [selectedEvent, setSelectedEvent] = useState(null)
  const [showPhotoFinder, setShowPhotoFinder] = useState(false)
  const [hasFaceDescriptor, setHasFaceDescriptor] = useState(false)
  const { isAuthenticated, user } = useAuth()

  useEffect(() => {
    fetchEvents()
  }, [activeTab])

  useEffect(() => {
    if (isAuthenticated && user?._id) {
      checkFaceStatus()
    }
  }, [isAuthenticated, user])

  const checkFaceStatus = async () => {
    try {
      const response = await axios.get('/api/users/me/face-status')
      setHasFaceDescriptor(response.data.hasFaceDescriptor)
    } catch (err) {
      console.error('Error checking face status:', err)
    }
  }

  const fetchEvents = async () => {
    setLoading(true)
    try {
      const endpoint = activeTab === 'upcoming' ? '/api/events/upcoming' : '/api/events/past'
      const response = await axios.get(endpoint)
      setEvents(response.data)
    } catch (error) {
      console.error('Error fetching events:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleJoinEvent = async (event) => {
    if (!isAuthenticated) {
      alert('Please login to join events')
      return
    }

    try {
      await axios.post(`/api/events/${event._id}/attend`)
      alert('Successfully joined the event!')
      fetchEvents()
    } catch (error) {
      alert(error.response?.data?.message || 'Failed to join event')
    }
  }

  const handleFindMyPhotos = () => {
    if (!isAuthenticated) {
      alert('Please login to find your photos')
      return
    }
    
    if (!hasFaceDescriptor) {
      alert('Please register your face first in your Profile page to use this feature')
      return
    }
    
    setShowPhotoFinder(true)
  }

  const formatDate = (dateString) => {
    const date = new Date(dateString)
    return date.toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  const isUserAttending = (event) => {
    return event.attendees?.some(attendee => attendee._id === user?._id)
  }

  return (
    <div className="container" style={{ padding: '2rem 0' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
        <h2>Events</h2>
        
        {/* Find My Photos Button - Only show for past events */}
        {activeTab === 'past' && isAuthenticated && (
          <button
            onClick={handleFindMyPhotos}
            style={{
              backgroundColor: hasFaceDescriptor ? '#7c3aed' : '#9ca3af',
              color: 'white',
              padding: '0.5rem 1rem',
              border: 'none',
              borderRadius: '0.375rem',
              cursor: hasFaceDescriptor ? 'pointer' : 'not-allowed',
              fontWeight: '500'
            }}
            title={hasFaceDescriptor ? 'Find photos of you in past events' : 'Register your face first'}
          >
            🔍 Find My Photos
          </button>
        )}
      </div>

      {/* Toggle Tabs */}
      <div style={{ 
        display: 'flex', 
        gap: '1rem', 
        marginBottom: '2rem',
        borderBottom: '2px solid #e5e7eb'
      }}>
        <button
          onClick={() => setActiveTab('upcoming')}
          style={{
            padding: '0.75rem 1.5rem',
            backgroundColor: activeTab === 'upcoming' ? '#2563eb' : 'transparent',
            color: activeTab === 'upcoming' ? 'white' : '#6b7280',
            border: 'none',
            borderRadius: '0.5rem 0.5rem 0 0',
            cursor: 'pointer',
            fontWeight: '500',
            transition: 'all 0.2s'
          }}
        >
          Upcoming Events
        </button>
        <button
          onClick={() => setActiveTab('past')}
          style={{
            padding: '0.75rem 1.5rem',
            backgroundColor: activeTab === 'past' ? '#2563eb' : 'transparent',
            color: activeTab === 'past' ? 'white' : '#6b7280',
            border: 'none',
            borderRadius: '0.5rem 0.5rem 0 0',
            cursor: 'pointer',
            fontWeight: '500',
            transition: 'all 0.2s'
          }}
        >
          Past Events
        </button>
      </div>

      {loading ? (
        <div className="text-center p-4">Loading events...</div>
      ) : events.length === 0 ? (
        <div className="card text-center">
          <p style={{ color: '#6b7280' }}>
            {activeTab === 'upcoming' 
              ? 'No upcoming events. Check back later!' 
              : 'No past events to show.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-2">
          {events.map(event => (
            <div key={event._id} className="card">
              {/* Event Type Badge */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1rem' }}>
                <span style={{
                  backgroundColor: event.type === 'Online' ? '#dbeafe' : '#d1fae5',
                  color: event.type === 'Online' ? '#1d4ed8' : '#059669',
                  padding: '0.25rem 0.75rem',
                  borderRadius: '1rem',
                  fontSize: '0.875rem',
                  fontWeight: '500'
                }}>
                  {event.type}
                </span>
                <span style={{ color: '#6b7280', fontSize: '0.875rem' }}>
                  {event.attendees?.length || 0} attending
                </span>
              </div>

              {/* Event Title */}
              <h3 style={{ marginBottom: '0.5rem' }}>{event.title}</h3>

              {/* Event Date */}
              <p style={{ color: '#6b7280', fontSize: '0.875rem', marginBottom: '1rem' }}>
                📅 {formatDate(event.date)}
              </p>

              {/* Event Location/Link */}
              {event.type === 'Online' && event.meetingLink && (
                <p style={{ marginBottom: '0.5rem' }}>
                  🔗 Meeting Link: <a href={event.meetingLink} target="_blank" rel="noopener noreferrer">Join Meeting</a>
                </p>
              )}
              {event.type === 'Offline' && event.location && (
                <p style={{ marginBottom: '0.5rem' }}>
                  📍 Location: {event.location}
                </p>
              )}

              {/* Event Description */}
              <p style={{ color: '#4b5563', marginBottom: '1rem' }}>
                {event.description.length > 150 
                  ? event.description.substring(0, 150) + '...' 
                  : event.description}
              </p>

              {/* Organizer */}
              <p style={{ fontSize: '0.875rem', color: '#6b7280', marginBottom: '1rem' }}>
                Organized by: {event.organizer?.name || 'Unknown'}
              </p>

              {/* Action Buttons */}
              <div style={{ display: 'flex', gap: '1rem' }}>
                {activeTab === 'upcoming' ? (
                  <button
                    onClick={() => handleJoinEvent(event)}
                    disabled={isUserAttending(event)}
                    className="primary"
                    style={{
                      flex: 1,
                      opacity: isUserAttending(event) ? 0.7 : 1
                    }}
                  >
                    {isUserAttending(event) ? '✓ Joined' : 'Join Event'}
                  </button>
                ) : (
                  event.photos?.length > 0 && (
                    <button
                      onClick={() => setSelectedEvent(event)}
                      className="primary"
                      style={{ flex: 1 }}
                    >
                      View Gallery ({event.photos.length})
                    </button>
                  )
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Photo Gallery Modal for Past Events */}
      {selectedEvent && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(0, 0, 0, 0.8)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1000,
          padding: '2rem'
        }}>
          <div style={{
            backgroundColor: 'white',
            borderRadius: '0.5rem',
            maxWidth: '900px',
            width: '100%',
            maxHeight: '90vh',
            overflow: 'auto'
          }}>
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              padding: '1.5rem',
              borderBottom: '1px solid #e5e7eb'
            }}>
              <h3>{selectedEvent.title} - Gallery</h3>
              <button
                onClick={() => setSelectedEvent(null)}
                style={{
                  background: 'none',
                  border: 'none',
                  fontSize: '1.5rem',
                  cursor: 'pointer',
                  padding: '0.5rem'
                }}
              >
                ×
              </button>
            </div>
            <div style={{ padding: '1.5rem' }}>
              <div className="grid grid-3">
                {selectedEvent.photos.map((photo, index) => (
                  <img
                    key={index}
                    src={photo}
                    alt={`Event photo ${index + 1}`}
                    style={{
                      width: '100%',
                      height: '200px',
                      objectFit: 'cover',
                      borderRadius: '0.5rem'
                    }}
                  />
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Photo Finder Modal */}
      {showPhotoFinder && (
        <PhotoFinder 
          onClose={() => setShowPhotoFinder(false)}
        />
      )}
    </div>
  )
}

export default Events
