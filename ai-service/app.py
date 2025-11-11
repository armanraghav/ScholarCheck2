from flask import Flask, request, jsonify
from flask_cors import CORS
import os
from dotenv import load_dotenv
import logging
from datetime import datetime
import traceback

# Load environment variables
load_dotenv()

# Import analysis modules
from services.grammar_analyzer import GrammarAnalyzer
from services.plagiarism_detector import PlagiarismDetector
from services.formatting_analyzer import FormattingAnalyzer
from services.readability_analyzer import ReadabilityAnalyzer
from utils.text_processor import TextProcessor
from utils.response_handler import ResponseHandler

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

# Initialize Flask app
app = Flask(__name__)
CORS(app)

# Configuration
app.config['MAX_CONTENT_LENGTH'] = int(os.getenv('MAX_CONTENT_LENGTH', 16 * 1024 * 1024))  # 16MB
app.config['SECRET_KEY'] = os.getenv('SECRET_KEY', 'your-secret-key-change-in-production')

# Initialize analyzers
grammar_analyzer = GrammarAnalyzer()
plagiarism_detector = PlagiarismDetector()
formatting_analyzer = FormattingAnalyzer()
readability_analyzer = ReadabilityAnalyzer()
text_processor = TextProcessor()
response_handler = ResponseHandler()

# Service metadata
SERVICE_VERSION = "1.0.0"
SERVICE_NAME = "ScholarCheck AI Analysis Service"

@app.route('/health', methods=['GET'])
def health_check():
    """Health check endpoint"""
    try:
        return jsonify({
            "status": "healthy",
            "service": SERVICE_NAME,
            "version": SERVICE_VERSION,
            "timestamp": datetime.utcnow().isoformat(),
            "uptime": "running"
        }), 200
    except Exception as e:
        logger.error(f"Health check failed: {str(e)}")
        return jsonify({
            "status": "unhealthy",
            "error": str(e),
            "timestamp": datetime.utcnow().isoformat()
        }), 500

@app.route('/status', methods=['GET'])
def service_status():
    """Service status and capabilities"""
    try:
        capabilities = {
            "grammar_check": True,
            "plagiarism_detection": True,
            "formatting_analysis": True,
            "readability_analysis": True,
            "languages_supported": ["en", "es", "fr", "de", "it"],
            "max_text_length": 1000000,  # 1M characters
            "supported_formats": ["text", "markdown"]
        }
        
        return jsonify({
            "service": SERVICE_NAME,
            "version": SERVICE_VERSION,
            "status": "operational",
            "capabilities": capabilities,
            "last_updated": datetime.utcnow().isoformat()
        }), 200
    except Exception as e:
        logger.error(f"Status check failed: {str(e)}")
        return jsonify({
            "status": "error",
            "error": str(e)
        }), 500

@app.route('/analyze', methods=['POST'])
def analyze_document():
    """Main analysis endpoint"""
    start_time = datetime.utcnow()
    
    try:
        # Validate request
        if not request.is_json:
            return response_handler.error_response(
                "Request must be JSON", 
                400
            )
        
        data = request.get_json()
        if not data or 'text' not in data:
            return response_handler.error_response(
                "Missing required field: 'text'", 
                400
            )
        
        text = data['text']
        options = data.get('options', {})
        
        # Validate text length
        if len(text) > 1000000:  # 1M characters max
            return response_handler.error_response(
                "Text too long. Maximum 1,000,000 characters allowed.", 
                400
            )
        
        if len(text.strip()) < 10:
            return response_handler.error_response(
                "Text too short. Minimum 10 characters required.", 
                400
            )
        
        logger.info(f"Starting analysis for text of length: {len(text)} characters")
        
        # Process text
        processed_text = text_processor.clean_text(text)
        
        # Initialize results
        results = {
            "grammarScore": 0,
            "plagiarismScore": 0,
            "formattingScore": 0,
            "readabilityScore": 0,
            "grammarAnalysis": {},
            "plagiarismAnalysis": {},
            "formattingAnalysis": {},
            "readabilityAnalysis": {}
        }
        
        # Grammar Analysis
        if options.get('grammarCheck', True):
            logger.info("Performing grammar analysis...")
            grammar_results = grammar_analyzer.analyze(processed_text, options)
            results["grammarScore"] = grammar_results["score"]
            results["grammarAnalysis"] = grammar_results["analysis"]
        
        # Plagiarism Detection
        if options.get('plagiarismCheck', True):
            logger.info("Performing plagiarism detection...")
            plagiarism_results = plagiarism_detector.detect(processed_text, options)
            results["plagiarismScore"] = plagiarism_results["score"]
            results["plagiarismAnalysis"] = plagiarism_results["analysis"]
        
        # Formatting Analysis
        if options.get('formattingCheck', True):
            logger.info("Performing formatting analysis...")
            formatting_results = formatting_analyzer.analyze(processed_text, options)
            results["formattingScore"] = formatting_results["score"]
            results["formattingAnalysis"] = formatting_results["analysis"]
        
        # Readability Analysis
        if options.get('readabilityCheck', True):
            logger.info("Performing readability analysis...")
            readability_results = readability_analyzer.analyze(processed_text, options)
            results["readabilityScore"] = readability_results["score"]
            results["readabilityAnalysis"] = readability_results["analysis"]
        
        # Calculate processing time
        processing_time = (datetime.utcnow() - start_time).total_seconds()
        
        logger.info(f"Analysis completed in {processing_time:.2f} seconds")
        
        return response_handler.success_response({
            **results,
            "processingTime": processing_time,
            "timestamp": datetime.utcnow().isoformat()
        })
        
    except ValueError as e:
        logger.error(f"Validation error: {str(e)}")
        return response_handler.error_response(str(e), 400)
    except Exception as e:
        logger.error(f"Analysis error: {str(e)}")
        logger.error(f"Traceback: {traceback.format_exc()}")
        return response_handler.error_response(
            "Internal server error during analysis", 
            500
        )

@app.route('/analyze/grammar', methods=['POST'])
def analyze_grammar_only():
    """Grammar analysis only endpoint"""
    try:
        data = request.get_json()
        if not data or 'text' not in data:
            return response_handler.error_response("Missing text field", 400)
        
        options = data.get('options', {})
        processed_text = text_processor.clean_text(data['text'])
        
        results = grammar_analyzer.analyze(processed_text, options)
        
        return response_handler.success_response(results)
        
    except Exception as e:
        logger.error(f"Grammar analysis error: {str(e)}")
        return response_handler.error_response(str(e), 500)

@app.route('/analyze/plagiarism', methods=['POST'])
def detect_plagiarism_only():
    """Plagiarism detection only endpoint"""
    try:
        data = request.get_json()
        if not data or 'text' not in data:
            return response_handler.error_response("Missing text field", 400)
        
        options = data.get('options', {})
        processed_text = text_processor.clean_text(data['text'])
        
        results = plagiarism_detector.detect(processed_text, options)
        
        return response_handler.success_response(results)
        
    except Exception as e:
        logger.error(f"Plagiarism detection error: {str(e)}")
        return response_handler.error_response(str(e), 500)

@app.route('/analyze/formatting', methods=['POST'])
def analyze_formatting_only():
    """Formatting analysis only endpoint"""
    try:
        data = request.get_json()
        if not data or 'text' not in data:
            return response_handler.error_response("Missing text field", 400)
        
        options = data.get('options', {})
        processed_text = text_processor.clean_text(data['text'])
        
        results = formatting_analyzer.analyze(processed_text, options)
        
        return response_handler.success_response(results)
        
    except Exception as e:
        logger.error(f"Formatting analysis error: {str(e)}")
        return response_handler.error_response(str(e), 500)

@app.route('/analyze/readability', methods=['POST'])
def analyze_readability_only():
    """Readability analysis only endpoint"""
    try:
        data = request.get_json()
        if not data or 'text' not in data:
            return response_handler.error_response("Missing text field", 400)
        
        options = data.get('options', {})
        processed_text = text_processor.clean_text(data['text'])
        
        results = readability_analyzer.analyze(processed_text, options)
        
        return response_handler.success_response(results)
        
    except Exception as e:
        logger.error(f"Readability analysis error: {str(e)}")
        return response_handler.error_response(str(e), 500)

@app.errorhandler(413)
def too_large(e):
    return response_handler.error_response("File too large", 413)

@app.errorhandler(404)
def not_found(e):
    return response_handler.error_response("Endpoint not found", 404)

@app.errorhandler(405)
def method_not_allowed(e):
    return response_handler.error_response("Method not allowed", 405)

@app.errorhandler(500)
def internal_error(e):
    logger.error(f"Internal server error: {str(e)}")
    return response_handler.error_response("Internal server error", 500)

if __name__ == '__main__':
    # Development server
    port = int(os.getenv('PORT', 8000))
    debug = os.getenv('FLASK_ENV') == 'development'
    
    logger.info(f"Starting {SERVICE_NAME} v{SERVICE_VERSION}")
    logger.info(f"Running on port {port} in {'debug' if debug else 'production'} mode")
    
    app.run(host='0.0.0.0', port=port, debug=debug)
