#!/bin/bash

# ScholarCheck Deployment Script
# This script helps deploy the complete ScholarCheck application

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Functions
print_status() {
    echo -e "${BLUE}[INFO]${NC} $1"
}

print_success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
}

print_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

print_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

check_dependencies() {
    print_status "Checking dependencies..."
    
    # Check Docker
    if ! command -v docker &> /dev/null; then
        print_error "Docker is not installed. Please install Docker first."
        exit 1
    fi
    
    # Check Docker Compose
    if ! command -v docker-compose &> /dev/null; then
        print_error "Docker Compose is not installed. Please install Docker Compose first."
        exit 1
    fi
    
    print_success "All dependencies are installed"
}

setup_environment() {
    print_status "Setting up environment files..."
    
    # Backend environment
    if [ ! -f "./backend/.env" ]; then
        if [ -f "./backend/config.example.env" ]; then
            cp ./backend/config.example.env ./backend/.env
            print_warning "Created backend/.env from example. Please update with your configuration."
        else
            print_error "Backend config.example.env not found"
            exit 1
        fi
    fi
    
    # AI Service environment
    if [ ! -f "./ai-service/.env" ]; then
        if [ -f "./ai-service/config.example.env" ]; then
            cp ./ai-service/config.example.env ./ai-service/.env
            print_warning "Created ai-service/.env from example. Please update with your configuration."
        else
            print_error "AI Service config.example.env not found"
            exit 1
        fi
    fi
    
    # Frontend environment
    if [ ! -f "./Frontend/.env" ]; then
        cat > ./Frontend/.env << EOF
REACT_APP_API_URL=http://localhost:5000/api
REACT_APP_WS_URL=ws://localhost:5000
EOF
        print_success "Created Frontend/.env"
    fi
    
    print_success "Environment files are ready"
}

build_services() {
    print_status "Building Docker images..."
    
    # Build all services
    docker-compose build --no-cache
    
    print_success "Docker images built successfully"
}

start_services() {
    print_status "Starting services..."
    
    # Start services in background
    docker-compose up -d
    
    print_success "Services started successfully"
}

wait_for_services() {
    print_status "Waiting for services to be ready..."
    
    # Wait for MongoDB
    print_status "Waiting for MongoDB..."
    while ! docker-compose exec mongodb mongosh --eval "db.runCommand('ping')" &> /dev/null; do
        sleep 2
    done
    print_success "MongoDB is ready"
    
    # Wait for AI Service
    print_status "Waiting for AI Service..."
    while ! curl -f http://localhost:8000/health &> /dev/null; do
        sleep 2
    done
    print_success "AI Service is ready"
    
    # Wait for Backend
    print_status "Waiting for Backend..."
    while ! curl -f http://localhost:5000/api/health &> /dev/null; do
        sleep 2
    done
    print_success "Backend is ready"
    
    # Wait for Frontend
    print_status "Waiting for Frontend..."
    while ! curl -f http://localhost:3000 &> /dev/null; do
        sleep 2
    done
    print_success "Frontend is ready"
}

show_status() {
    print_status "Service Status:"
    echo ""
    
    # Show running containers
    docker-compose ps
    
    echo ""
    print_status "Service URLs:"
    echo "  Frontend:    http://localhost:3000"
    echo "  Backend:     http://localhost:5000"
    echo "  AI Service:  http://localhost:8000"
    echo "  MongoDB:     mongodb://localhost:27017"
    echo ""
}

stop_services() {
    print_status "Stopping services..."
    
    docker-compose down
    
    print_success "Services stopped"
}

cleanup() {
    print_status "Cleaning up..."
    
    # Stop services
    docker-compose down -v
    
    # Remove images
    docker-compose down --rmi all
    
    print_success "Cleanup completed"
}

show_logs() {
    print_status "Showing service logs..."
    
    docker-compose logs -f
}

# Main script logic
case "$1" in
    "setup")
        check_dependencies
        setup_environment
        print_success "Setup completed. Please update the .env files with your configuration."
        ;;
    "build")
        check_dependencies
        build_services
        ;;
    "start")
        check_dependencies
        start_services
        wait_for_services
        show_status
        ;;
    "stop")
        stop_services
        ;;
    "restart")
        stop_services
        start_services
        wait_for_services
        show_status
        ;;
    "status")
        show_status
        ;;
    "logs")
        show_logs
        ;;
    "cleanup")
        cleanup
        ;;
    "deploy")
        check_dependencies
        setup_environment
        build_services
        start_services
        wait_for_services
        show_status
        print_success "Deployment completed successfully!"
        ;;
    *)
        echo "ScholarCheck Deployment Script"
        echo ""
        echo "Usage: $0 {setup|build|start|stop|restart|status|logs|cleanup|deploy}"
        echo ""
        echo "Commands:"
        echo "  setup   - Setup environment files"
        echo "  build   - Build Docker images"
        echo "  start   - Start all services"
        echo "  stop    - Stop all services"
        echo "  restart - Restart all services"
        echo "  status  - Show service status"
        echo "  logs    - Show service logs"
        echo "  cleanup - Stop services and remove images"
        echo "  deploy  - Complete deployment (setup + build + start)"
        echo ""
        echo "Examples:"
        echo "  $0 setup    # Initial setup"
        echo "  $0 deploy   # Full deployment"
        echo "  $0 status   # Check status"
        echo "  $0 logs     # View logs"
        ;;
esac
