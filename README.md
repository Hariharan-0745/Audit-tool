# Digital Audit Tool

A full-stack web application for managing digital audits, built with React (frontend) and Node.js/Express (backend).

## Project Structure

```
/workspace
├── backend/          # Node.js/Express API server
│   ├── config/       # Database configuration
│   ├── controllers/  # Request handlers
│   ├── middleware/   # Custom middleware (auth, etc.)
│   ├── models/       # Mongoose data models
│   ├── routes/       # API route definitions
│   └── server.js     # Application entry point
└── frontend/         # React application (Vite)
    ├── public/       # Static assets
    └── src/          # React source code
```

## Features

- User authentication with JWT
- Audit request management
- Vendor management
- Vendor self-service portal
- Dashboard with data visualization (Recharts)

## Tech Stack

### Backend
- **Node.js** with Express.js
- **MongoDB** with Mongoose ODM
- **JWT** for authentication
- **bcryptjs** for password hashing
- **CORS** enabled

### Frontend
- **React 19** with Vite
- **React Router** for navigation
- **Axios** for HTTP requests
- **Recharts** for data visualization
- **Lucide React** for icons

## Getting Started

### Prerequisites

- Node.js (v18 or higher recommended)
- MongoDB instance (local or cloud)

### Backend Setup

```bash
cd backend

# Install dependencies
npm install

# Create a .env file with the following variables:
# PORT=5000
# MONGODB_URI=your_mongodb_connection_string
# JWT_SECRET=your_secret_key

# Start the server
npm start
```

### Frontend Setup

```bash
cd frontend

# Install dependencies
npm install

# Start development server
npm run dev
```

## Available Scripts

### Backend
- `npm start` - Start the server (via server.js)

### Frontend
- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run lint` - Run ESLint
- `npm run preview` - Preview production build

## API Endpoints

- `/api/auth/*` - Authentication routes
- `/api/audits/*` - Audit management routes
- `/api/vendors/*` - Vendor management routes
- `/api/vendor-self/*` - Vendor self-service routes

PROJECT DONE BY HARIHARAN ❤️
