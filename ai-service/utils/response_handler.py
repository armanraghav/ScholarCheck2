from flask import jsonify
from typing import Any, Dict

class ResponseHandler:
    """Utility class for handling API responses"""
    
    def __init__(self):
        """Initialize response handler"""
        pass
    
    def success_response(self, data: Any = None, message: str = "Success") -> tuple:
        """
        Create a successful response
        
        Args:
            data: Response data
            message: Success message
            
        Returns:
            Tuple of (response, status_code)
        """
        response = {
            "success": True,
            "message": message
        }
        
        if data is not None:
            response["data"] = data
        
        return jsonify(response), 200
    
    def error_response(self, error_message: str, status_code: int = 400, 
                      error_code: str = None, details: Any = None) -> tuple:
        """
        Create an error response
        
        Args:
            error_message: Error message
            status_code: HTTP status code
            error_code: Optional error code
            details: Optional error details
            
        Returns:
            Tuple of (response, status_code)
        """
        response = {
            "success": False,
            "error": error_message
        }
        
        if error_code:
            response["errorCode"] = error_code
        
        if details:
            response["details"] = details
        
        return jsonify(response), status_code
    
    def validation_error_response(self, validation_errors: list) -> tuple:
        """
        Create a validation error response
        
        Args:
            validation_errors: List of validation errors
            
        Returns:
            Tuple of (response, status_code)
        """
        return self.error_response(
            "Validation failed",
            400,
            "VALIDATION_ERROR",
            validation_errors
        )
    
    def not_found_response(self, resource: str = "Resource") -> tuple:
        """
        Create a not found response
        
        Args:
            resource: Name of the resource that wasn't found
            
        Returns:
            Tuple of (response, status_code)
        """
        return self.error_response(
            f"{resource} not found",
            404,
            "NOT_FOUND"
        )
    
    def unauthorized_response(self, message: str = "Unauthorized") -> tuple:
        """
        Create an unauthorized response
        
        Args:
            message: Unauthorized message
            
        Returns:
            Tuple of (response, status_code)
        """
        return self.error_response(
            message,
            401,
            "UNAUTHORIZED"
        )
    
    def forbidden_response(self, message: str = "Forbidden") -> tuple:
        """
        Create a forbidden response
        
        Args:
            message: Forbidden message
            
        Returns:
            Tuple of (response, status_code)
        """
        return self.error_response(
            message,
            403,
            "FORBIDDEN"
        )
    
    def rate_limit_response(self, message: str = "Rate limit exceeded") -> tuple:
        """
        Create a rate limit response
        
        Args:
            message: Rate limit message
            
        Returns:
            Tuple of (response, status_code)
        """
        return self.error_response(
            message,
            429,
            "RATE_LIMIT_EXCEEDED"
        )
    
    def internal_error_response(self, message: str = "Internal server error") -> tuple:
        """
        Create an internal server error response
        
        Args:
            message: Error message
            
        Returns:
            Tuple of (response, status_code)
        """
        return self.error_response(
            message,
            500,
            "INTERNAL_ERROR"
        )
    
    def service_unavailable_response(self, message: str = "Service temporarily unavailable") -> tuple:
        """
        Create a service unavailable response
        
        Args:
            message: Service unavailable message
            
        Returns:
            Tuple of (response, status_code)
        """
        return self.error_response(
            message,
            503,
            "SERVICE_UNAVAILABLE"
        )
