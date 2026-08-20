package com.vinaykpro.uno.api;

import com.vinaykpro.uno.dto.ApiError;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

import java.util.NoSuchElementException;

@RestControllerAdvice
public class GlobalExceptionHandler {

    // 1. Client sent bad data/arguments (e.g., missing fields) -> 400 Bad Request
    @ExceptionHandler(IllegalArgumentException.class)
    public ResponseEntity<ApiError> handleIllegalArgument(IllegalArgumentException ex) {
        ApiError error = new ApiError(HttpStatus.BAD_REQUEST, ex.getMessage());
        return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(error);
    }

    // 2. Authentication failed (e.g., wrong password, expired token) -> 401 Unauthorized
    @ExceptionHandler(SecurityException.class)
    public ResponseEntity<ApiError> handleUnauthorized(SecurityException ex) {
        ApiError error = new ApiError(HttpStatus.UNAUTHORIZED, ex.getMessage());
        return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(error);
    }

    // 3. Authenticated but no permission (e.g., not host, not belonging in room) -> 403 Forbidden
    @ExceptionHandler(UnsupportedOperationException.class)
    public ResponseEntity<ApiError> handleForbidden(UnsupportedOperationException ex) {
        ApiError error = new ApiError(HttpStatus.FORBIDDEN, ex.getMessage());
        return ResponseEntity.status(HttpStatus.FORBIDDEN).body(error);
    }

    // 4. No info found (e.g., invalid room id) -> 404 Not found
    @ExceptionHandler(NoSuchElementException.class)
    public ResponseEntity<ApiError> handleForbidden(NoSuchElementException ex) {
        ApiError error = new ApiError(HttpStatus.NOT_FOUND, ex.getMessage());
        return ResponseEntity.status(HttpStatus.NOT_FOUND).body(error);
    }

    // 5. Client sent duplicate data/arguments (e.g., username that already exists) -> 409 Conflict
    @ExceptionHandler(IllegalStateException.class)
    public ResponseEntity<ApiError> handleIllegalArgument(IllegalStateException ex) {
        ApiError error = new ApiError(HttpStatus.CONFLICT, ex.getMessage());
        return ResponseEntity.status(HttpStatus.CONFLICT).body(error);
    }

    // Fallback for any unhandled server crashes -> 500 Internal Server Error
    @ExceptionHandler(Exception.class)
    public ResponseEntity<ApiError> handleGenericException(Exception ex) {
        // Log the actual exception locally for you to debug, but hide details from the client
        ApiError error = new ApiError(HttpStatus.INTERNAL_SERVER_ERROR, "An unexpected server error occurred.");
        return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(error);
    }
}
