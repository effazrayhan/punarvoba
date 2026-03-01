# Punarvoba - Memory Bank

## Project Overview
**Punarvoba** is a MERN stack organizational alumni portal designed to connect alumni of an organization, facilitate photo discovery through AI face recognition, and manage a financial aid system.

## Tech Stack
- **Frontend**: React + Vite
- **Backend**: Node.js + Express
- **Database**: MongoDB (Mongoose ODM)
- **Authentication**: JWT with email/phone signup

## Key Features
1. **User Authentication**: Email and phone number signup/login
2. **AI Face Recognition**: Photo discovery and tagging
3. **Financial Aid System**: Grant management and application tracking

## Project Structure
```
punarvoba/
├── backend/          # Express API server
├── frontend/         # Vite + React application
├── package.json      # Root with concurrently
└── brief.md          # Project brief
```

## Decisions & Notes
- Using concurrently to run frontend and backend simultaneously
- MongoDB for flexible document storage
- JWT for stateless authentication
