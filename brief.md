# Punarvoba - Project Brief

## Project Overview

**Punarvoba** is a MERN stack organizational alumni portal designed to connect alumni of an organization, facilitate photo discovery through AI face recognition, and manage a financial aid system.

## Tech Stack

- **Frontend**: React + Vite
- **Backend**: Node.js + Express
- **Database**: MongoDB (Mongoose ODM)
- **Authentication**: JWT with email/phone signup

## Core Features

### 1. User Authentication
- Email and phone number signup/login
- JWT-based stateless authentication
- Secure password hashing

### 2. AI Face Recognition Photo Discovery
- Photo upload and storage
- Face detection and recognition
- Automated photo tagging
- Photo search by faces

### 3. Financial Aid System
- Grant management
- Application tracking
- Admin dashboard for approvals

## Project Structure

```
punarvoba/
├── backend/                  # Express API server
│   ├── config/              # Configuration files
│   ├── controllers/         # Route controllers
│   ├── middleware/          # Custom middleware
│   ├── models/              # Mongoose models
│   ├── routes/              # API routes
│   ├── utils/               # Utility functions
│   ├── server.js            # Entry point
│   └── package.json         # Backend dependencies
│
├── frontend/                 # Vite + React application
│   ├── src/
│   │   ├── components/     # React components
│   │   ├── pages/          # Page components
│   │   ├── hooks/          # Custom hooks
│   │   ├── context/        # React context
│   │   ├── services/       # API services
│   │   ├── utils/          # Utility functions
│   │   ├── App.jsx         # Main App component
│   │   └── main.jsx        # Entry point
│   ├── index.html          # HTML template
│   ├── vite.config.js      # Vite configuration
│   └── package.json        # Frontend dependencies
│
├── package.json             # Root with concurrently
└── brief.md                 # This file
```

## Development Commands

- `npm run dev` - Run both frontend and backend concurrently
- `npm run server` - Run only backend
- `npm run client` - Run only frontend
- `npm install` - Install all dependencies

## Environment Variables

### Backend (.env)
```
PORT=5000
MONGODB_URI=mongodb://localhost:27017/punarvoba
JWT_SECRET=your_jwt_secret_key
```

### Frontend (.env)
```
VITE_API_URL=http://localhost:5000/api
```

## API Endpoints (Planned)

### Authentication
- POST /api/auth/register - Register new user
- POST /api/auth/login - Login user
- GET /api/auth/me - Get current user

### Users
- GET /api/users - Get all users
- GET /api/users/:id - Get user by ID

### Photos
- POST /api/photos - Upload photo
- GET /api/photos - Get all photos
- GET /api/photos/:id - Get photo by ID
- POST /api/photos/detect-faces - Detect faces in photo

### Financial Aid
- POST /api/aid/apply - Apply for financial aid
- GET /api/aid/applications - Get all applications
- PATCH /api/aid/applications/:id - Update application status

## Design Considerations

- Responsive UI with mobile-first approach
- Clean, modern interface using Material UI or Tailwind CSS
- RESTful API design
- Error handling and validation
- Security best practices
