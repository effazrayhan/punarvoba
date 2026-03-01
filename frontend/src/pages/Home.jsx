import { Link } from 'react-router-dom'

const Home = () => {
  return (
    <div className="container">
      <section className="hero" style={{ padding: '4rem 0', textAlign: 'center' }}>
        <h1 style={{ fontSize: '3rem', marginBottom: '1rem' }}>
          Welcome to Punarvoba
        </h1>
        <p style={{ fontSize: '1.25rem', color: '#6b7280', marginBottom: '2rem' }}>
          Connect with alumni, discover memories, and access financial support
        </p>
        <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center' }}>
          <Link to="/register">
            <button className="primary">Join Now</button>
          </Link>
          <Link to="/alumni">
            <button className="secondary">Browse Alumni</button>
          </Link>
        </div>
      </section>

      <section className="features" style={{ padding: '2rem 0' }}>
        <div className="grid grid-3">
          <div className="card">
            <h3>📚 Alumni Directory</h3>
            <p>
              Connect with fellow alumni from your organization. 
              Search and network with professionals across various fields.
            </p>
          </div>
          <div className="card">
            <h3>📷 Photo Discovery</h3>
            <p>
              AI-powered face recognition helps you discover and tag 
              yourself in photos from past events.
            </p>
          </div>
          <div className="card">
            <h3>💰 Financial Aid</h3>
            <p>
              Access grants and financial support programs available 
              exclusively for alumni.
            </p>
          </div>
        </div>
      </section>
    </div>
  )
}

export default Home
