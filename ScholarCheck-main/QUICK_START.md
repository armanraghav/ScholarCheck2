# 🚀 ScholarCheck Quick Start Guide

## Option 1: Docker Compose (Recommended)

### Prerequisites
- Docker Desktop installed
- Docker Compose installed

### Steps
1. **Navigate to project directory:**
   ```bash
   cd ScholarCheck-main
   ```

2. **Create environment files:**
   
   Create `backend/.env`:
   ```env
   PORT=5000
   MONGO_URI=mongodb://mongodb:27017/scholarcheck
   JWT_SECRET=your-super-secret-jwt-key-change-this-in-production
   JWT_LIFETIME=30d
   AI_SERVICE_URL=http://ai-service:8000
   CORS_ORIGIN=http://localhost:3000
   ```

   Create `ai-service/.env`:
   ```env
   FLASK_APP=app.py
   FLASK_ENV=development
   LANGUAGE_TOOL_API_URL=https://api.languagetool.org/v2
   ```

3. **Run the application:**
   ```bash
   # Windows
   deploy.bat
   
   # Linux/Mac
   chmod +x deploy.sh
   ./deploy.sh
   
   # Or directly with Docker Compose
   docker-compose up --build
   ```

4. **Access the application:**
   - Frontend: http://localhost:3000
   - Backend API: http://localhost:5000
   - AI Service: http://localhost:8000

## Option 2: Manual Setup

### Prerequisites
- Node.js (v18+)
- Python (v3.8+)
- MongoDB (local or cloud)

### Step 1: Setup Backend
```bash
cd backend
npm install
cp config.example.env .env
# Edit .env with your settings
npm run dev
```

### Step 2: Setup AI Service
```bash
cd ai-service
pip install -r requirements.txt
cp config.example.env .env
# Edit .env with your settings
python app.py
```

### Step 3: Setup Frontend
```bash
cd Frontend
npm install
npm run dev
```

### Step 4: Setup MongoDB
- Install MongoDB locally or use MongoDB Atlas
- Update MONGO_URI in backend/.env

## Troubleshooting

### Common Issues

1. **Port already in use:**
   - Change ports in docker-compose.yml or .env files

2. **MongoDB connection failed:**
   - Ensure MongoDB is running
   - Check MONGO_URI in backend/.env

3. **Docker build failed:**
   - Ensure Docker Desktop is running
   - Try: `docker-compose down && docker-compose up --build`

4. **Python dependencies failed:**
   - Try: `pip install --upgrade pip`
   - Install dependencies individually if needed

### Service URLs
- Frontend: http://localhost:3000
- Backend: http://localhost:5000
- AI Service: http://localhost:8000
- MongoDB: mongodb://localhost:27017

### Default Login Credentials
For testing, you can create an account through the signup page.

## Development Tips

1. **View logs:**
   ```bash
   docker-compose logs -f [service-name]
   ```

2. **Restart services:**
   ```bash
   docker-compose restart [service-name]
   ```

3. **Stop all services:**
   ```bash
   docker-compose down
   ```

4. **Rebuild everything:**
   ```bash
   docker-compose down
   docker-compose up --build
   ```
