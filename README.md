# ScholarCheck - Academic Paper Review Assistant

ScholarCheck is a comprehensive academic paper review platform that helps students, researchers, and educators improve the quality of their manuscripts before submission. The platform provides AI-powered analysis of grammar, plagiarism detection, formatting compliance, and readability assessment.

## 🚀 Features

### ✅ Implemented Features

- **User Authentication & Management**
  - Secure JWT-based authentication
  - User registration and profile management
  - Role-based access control (student, researcher, educator, admin)
  - Subscription management with usage limits

- **Document Management**
  - Secure file upload (PDF, DOCX)
  - Document metadata extraction
  - File storage and organization
  - Document history and versioning

- **AI-Powered Analysis**
  - Grammar and spelling checking using LanguageTool
  - Plagiarism detection and similarity analysis
  - Academic formatting compliance (APA, MLA, Chicago, etc.)
  - Readability analysis with multiple metrics

- **Real-time Processing**
  - WebSocket-based real-time updates
  - Progress tracking for analysis
  - Live notifications and status updates

- **Comprehensive Dashboard**
  - Analysis results visualization
  - Statistics and performance metrics
  - Document management interface
  - User profile and settings

### 🔄 Architecture

ScholarCheck follows a microservices architecture with the following components:

```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   Frontend      │    │    Backend      │    │  AI Service     │
│   (React)       │◄──►│  (Node.js)      │◄──►│   (Python)      │
│   Port: 3000    │    │   Port: 5000    │    │   Port: 8000    │
└─────────────────┘    └─────────────────┘    └─────────────────┘
         │                       │                       │
         │                       │                       │
         └───────────────────────┼───────────────────────┘
                                 │
                    ┌─────────────────┐
                    │    MongoDB      │
                    │   Port: 27017   │
                    └─────────────────┘
```

## 🛠 Technology Stack

### Frontend
- **React 19** with modern hooks and functional components
- **Tailwind CSS** for responsive and modern UI design
- **React Router** for client-side routing
- **Axios** for API communication
- **WebSocket** for real-time updates

### Backend
- **Node.js** with Express.js framework
- **MongoDB** with Mongoose ODM
- **JWT** for authentication
- **Multer** for file uploads
- **Socket.IO** for real-time communication
- **Helmet** for security headers
- **Express Rate Limit** for API protection

### AI Service
- **Python Flask** for microservice architecture
- **LanguageTool** for grammar checking
- **spaCy** for natural language processing
- **textstat** for readability analysis
- **NLTK** for text processing
- **Custom algorithms** for plagiarism detection

### Infrastructure
- **Docker** for containerization
- **Docker Compose** for orchestration
- **Nginx** for reverse proxy (optional)
- **MongoDB** for data persistence

## 🚀 Quick Start

### Prerequisites
- Docker and Docker Compose
- Git

### 1. Clone the Repository
```bash
git clone <repository-url>
cd ScholarCheck-main
```

### 2. Deploy with Docker (Recommended)

**For Windows:**
```bash
deploy.bat deploy
```

**For Linux/macOS:**
```bash
chmod +x deploy.sh
./deploy.sh deploy
```

### 3. Manual Setup (Alternative)

Follow the detailed setup guide in [SETUP.md](./SETUP.md) for manual installation.

### 4. Access the Application

Once deployed, access the application at:
- **Frontend**: http://localhost:3000
- **Backend API**: http://localhost:5000
- **AI Service**: http://localhost:8000

## 📖 Documentation

- **[Setup Guide](./SETUP.md)** - Detailed installation and configuration instructions
- **[API Documentation](./docs/API.md)** - Complete API reference
- **[Development Guide](./docs/DEVELOPMENT.md)** - Development setup and guidelines
- **[Deployment Guide](./docs/DEPLOYMENT.md)** - Production deployment instructions

## 🔧 Development

### Local Development Setup

1. **Start MongoDB**
   ```bash
   # Install and start MongoDB locally
   # Or use Docker: docker run -d -p 27017:27017 mongo:6.0
   ```

2. **Backend Development**
   ```bash
   cd backend
   npm install
   cp config.example.env .env
   # Edit .env with your configuration
   npm run dev
   ```

3. **AI Service Development**
   ```bash
   cd ai-service
   python -m venv venv
   source venv/bin/activate  # Windows: venv\Scripts\activate
   pip install -r requirements.txt
   cp config.example.env .env
   # Edit .env with your configuration
   python app.py
   ```

4. **Frontend Development**
   ```bash
   cd Frontend
   npm install
   # Create .env file with API URLs
   npm run dev
   ```

### Available Scripts

**Backend:**
- `npm run dev` - Start development server with nodemon
- `npm start` - Start production server
- `npm test` - Run tests

**Frontend:**
- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run preview` - Preview production build

**AI Service:**
- `python app.py` - Start development server
- `gunicorn -w 4 -b 0.0.0.0:8000 app:app` - Start production server

## 🔒 Security Features

- JWT-based authentication with secure token handling
- Rate limiting to prevent abuse
- Input validation and sanitization
- CORS configuration
- Security headers with Helmet
- File upload validation
- SQL injection protection
- XSS protection

## 📊 Monitoring & Logging

- Health check endpoints for all services
- Structured logging with different levels
- Error tracking and reporting
- Performance metrics
- Real-time service status monitoring

## 🚀 Production Deployment

### Docker Deployment (Recommended)
```bash
# Full deployment
./deploy.sh deploy

# Or step by step
./deploy.sh setup
./deploy.sh build
./deploy.sh start
```

### Cloud Deployment
- **AWS**: Use ECS, EKS, or EC2 with Docker
- **Google Cloud**: Use Cloud Run or GKE
- **Azure**: Use Container Instances or AKS
- **DigitalOcean**: Use App Platform or Droplets

### Environment Variables
Ensure all required environment variables are set:
- Database connection strings
- JWT secrets
- API keys for external services
- CORS origins
- File upload limits

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📝 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🆘 Support

For support and questions:
1. Check the [Setup Guide](./SETUP.md) for common issues
2. Review the [API Documentation](./docs/API.md)
3. Check service logs for error details
4. Open an issue on GitHub

## 🎯 Roadmap

### Phase 1 (Current)
- ✅ Core backend API with authentication
- ✅ AI analysis microservice
- ✅ Frontend with real API integration
- ✅ Docker containerization
- ✅ Basic security measures

### Phase 2 (Next)
- 🔄 Advanced file processing
- 🔄 Real-time analysis with WebSockets
- 🔄 Enhanced plagiarism detection
- 🔄 Advanced formatting rules
- 🔄 User analytics and reporting

### Phase 3 (Future)
- 📋 Machine learning model improvements
- 📋 Multi-language support
- 📋 Advanced collaboration features
- 📋 Mobile application
- 📋 Integration with academic databases

---

**ScholarCheck** - Accelerating academic excellence through AI-powered paper review.
