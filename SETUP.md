# ScholarCheck Setup Guide

This guide will help you set up and run the complete ScholarCheck application with all its components.

## Prerequisites

Before starting, ensure you have the following installed:

- **Node.js** (v18 or higher)
- **Python** (v3.8 or higher)
- **MongoDB** (v4.4 or higher)
- **Git**

## Project Structure

```
ScholarCheck-main/
├── Frontend/                 # React frontend application
├── backend/                  # Node.js/Express backend API
├── ai-service/              # Python Flask AI microservice
└── README.md
```

## Setup Instructions

### 1. Database Setup (MongoDB)

#### Install MongoDB
- **Windows**: Download from [MongoDB Community Server](https://www.mongodb.com/try/download/community)
- **macOS**: `brew install mongodb-community`
- **Linux**: Follow [MongoDB installation guide](https://docs.mongodb.com/manual/installation/)

#### Start MongoDB
```bash
# Windows
net start MongoDB

# macOS/Linux
brew services start mongodb-community
# or
sudo systemctl start mongod
```

#### Create Database
```bash
mongo
> use scholarcheck
> db.createUser({
    user: "scholarcheck",
    pwd: "your-password",
    roles: [{ role: "readWrite", db: "scholarcheck" }]
  })
```

### 2. Backend Setup (Node.js/Express)

#### Navigate to backend directory
```bash
cd ScholarCheck-main/backend
```

#### Install dependencies
```bash
npm install
```

#### Environment Configuration
```bash
# Copy example environment file
cp config.example.env .env

# Edit .env file with your configuration
```

**Required environment variables:**
```env
# Server Configuration
PORT=5000
NODE_ENV=development

# Database Configuration
MONGODB_URI=mongodb://localhost:27017/scholarcheck

# JWT Configuration
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production
JWT_EXPIRE=7d

# AI Service Configuration
AI_SERVICE_URL=http://localhost:8000
AI_SERVICE_TIMEOUT=30000

# File Upload Configuration
MAX_FILE_SIZE=10485760
UPLOAD_PATH=./uploads
ALLOWED_FILE_TYPES=pdf,docx

# Security Configuration
CORS_ORIGIN=http://localhost:3000
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100
```

#### Create uploads directory
```bash
mkdir uploads
```

#### Start the backend server
```bash
# Development mode
npm run dev

# Production mode
npm start
```

The backend will be available at `http://localhost:5000`

### 3. AI Service Setup (Python/Flask)

#### Navigate to AI service directory
```bash
cd ScholarCheck-main/ai-service
```

#### Create virtual environment
```bash
python -m venv venv

# Windows
venv\Scripts\activate

# macOS/Linux
source venv/bin/activate
```

#### Install dependencies
```bash
pip install -r requirements.txt
```

#### Environment Configuration
```bash
# Copy example environment file
cp config.example.env .env

# Edit .env file with your configuration
```

**Required environment variables:**
```env
# Flask Configuration
FLASK_ENV=development
PORT=8000
SECRET_KEY=your-secret-key-change-in-production

# Content Limits
MAX_CONTENT_LENGTH=16777216

# External APIs (Optional)
OPENAI_API_KEY=your-openai-api-key
PLAGIARISM_API_KEY=your-plagiarism-api-key

# LanguageTool Configuration
LANGUAGE_TOOL_LANGUAGE=en-US
```

#### Download required language models
```bash
# Download English language model for spaCy
python -m spacy download en_core_web_sm

# Download NLTK data
python -c "import nltk; nltk.download('punkt'); nltk.download('averaged_perceptron_tagger')"
```

#### Start the AI service
```bash
# Development mode
python app.py

# Production mode with Gunicorn
gunicorn -w 4 -b 0.0.0.0:8000 app:app
```

The AI service will be available at `http://localhost:8000`

### 4. Frontend Setup (React)

#### Navigate to frontend directory
```bash
cd ScholarCheck-main/Frontend
```

#### Install dependencies
```bash
npm install
```

#### Environment Configuration
Create a `.env` file in the Frontend directory:
```env
REACT_APP_API_URL=http://localhost:5000/api
REACT_APP_WS_URL=ws://localhost:5000
```

#### Start the frontend development server
```bash
npm run dev
```

The frontend will be available at `http://localhost:3000`

## Running the Complete Application

### Development Mode

1. **Start MongoDB** (if not already running)
2. **Start the AI Service**:
   ```bash
   cd ScholarCheck-main/ai-service
   source venv/bin/activate  # or venv\Scripts\activate on Windows
   python app.py
   ```
3. **Start the Backend**:
   ```bash
   cd ScholarCheck-main/backend
   npm run dev
   ```
4. **Start the Frontend**:
   ```bash
   cd ScholarCheck-main/Frontend
   npm run dev
   ```

### Production Mode

For production deployment, use process managers like PM2 for Node.js and systemd for Python services.

## API Endpoints

### Backend API (http://localhost:5000/api)

#### Authentication
- `POST /auth/register` - User registration
- `POST /auth/login` - User login
- `GET /auth/me` - Get current user
- `PUT /auth/updatedetails` - Update user details
- `PUT /auth/updatepassword` - Update password
- `POST /auth/logout` - Logout
- `DELETE /auth/deleteaccount` - Delete account

#### Documents
- `POST /documents/upload` - Upload document
- `GET /documents` - Get user documents
- `GET /documents/:id` - Get single document
- `PUT /documents/:id` - Update document
- `DELETE /documents/:id` - Delete document
- `GET /documents/:id/download` - Download document
- `GET /documents/:id/stats` - Get document statistics

#### Analysis
- `POST /analysis/start/:documentId` - Start analysis
- `GET /analysis/:id` - Get analysis results
- `GET /analysis/document/:documentId` - Get document analyses
- `GET /analysis` - Get user analyses
- `DELETE /analysis/:id` - Cancel analysis
- `GET /analysis/stats/overview` - Get analysis statistics

#### Users
- `GET /users/profile` - Get user profile
- `PUT /users/profile` - Update user profile
- `GET /users/stats` - Get user statistics
- `GET /users/documents/summary` - Get documents summary
- `GET /users/subscription` - Get subscription info

### AI Service API (http://localhost:8000)

- `GET /health` - Health check
- `GET /status` - Service status
- `POST /analyze` - Full document analysis
- `POST /analyze/grammar` - Grammar analysis only
- `POST /analyze/plagiarism` - Plagiarism detection only
- `POST /analyze/formatting` - Formatting analysis only
- `POST /analyze/readability` - Readability analysis only

## WebSocket Events

The application uses WebSocket for real-time updates:

- `analysis-progress` - Analysis progress updates
- `analysis-complete` - Analysis completion notification
- `analysis-error` - Analysis error notification

## Features Implemented

### ✅ Completed Features

1. **Backend API Development**
   - Node.js/Express server with JWT authentication
   - MongoDB integration with Mongoose
   - File upload handling with Multer
   - Rate limiting and security middleware
   - WebSocket support for real-time updates

2. **Database Integration**
   - User management with authentication
   - Document storage and metadata
   - Analysis results and history
   - Comprehensive data models

3. **Python AI Microservice**
   - Grammar analysis using LanguageTool
   - Plagiarism detection simulation
   - Formatting analysis for academic standards
   - Readability analysis with multiple metrics
   - RESTful API with error handling

4. **Frontend Integration**
   - Real API integration replacing mock authentication
   - WebSocket service for real-time updates
   - Error handling and user feedback
   - Responsive design with Tailwind CSS

### 🚧 In Progress Features

1. **File Upload Implementation**
   - PDF/DOCX text extraction
   - Secure file storage
   - File validation and processing

2. **AI Analysis Integration**
   - Real-time analysis progress
   - Analysis result display
   - Historical analysis tracking

### 📋 Pending Features

1. **Real-time Analysis & Reporting**
   - WebSocket integration for live updates
   - Progress tracking and notifications
   - Analysis queue management

2. **Security Hardening**
   - Input validation and sanitization
   - CORS configuration
   - Security headers and rate limiting

3. **Production Deployment**
   - Docker containerization
   - Environment configuration
   - Monitoring and logging

## Troubleshooting

### Common Issues

1. **MongoDB Connection Error**
   - Ensure MongoDB is running
   - Check connection string in .env file
   - Verify database permissions

2. **AI Service Not Responding**
   - Check if Python dependencies are installed
   - Verify virtual environment is activated
   - Check port 8000 is available

3. **Frontend API Connection Error**
   - Verify backend is running on port 5000
   - Check CORS configuration
   - Ensure API_URL in frontend .env is correct

4. **File Upload Issues**
   - Check uploads directory exists
   - Verify file size limits
   - Ensure proper file permissions

### Logs and Debugging

- **Backend logs**: Check console output or PM2 logs
- **AI Service logs**: Check console output or systemd logs
- **Frontend errors**: Check browser console and network tab

## Development Tips

1. **Use development mode** for all services during development
2. **Check logs regularly** for errors and debugging information
3. **Test API endpoints** using tools like Postman or curl
4. **Use browser developer tools** for frontend debugging
5. **Keep environment files secure** and never commit them to version control

## Next Steps

1. Complete file upload and processing implementation
2. Integrate real-time WebSocket updates
3. Add comprehensive error handling and validation
4. Implement production deployment with Docker
5. Add monitoring and logging systems
6. Performance optimization and caching
7. Add comprehensive testing suite

## Support

For issues and questions:
1. Check the troubleshooting section above
2. Review the API documentation
3. Check service logs for error details
4. Ensure all prerequisites are properly installed
