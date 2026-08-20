package com.vinaykpro.uno.dto;

import org.springframework.http.HttpStatus;

public class ApiError {
    private final int status;
    private final String error;
    private final String message;
    private final long timestamp;

    public ApiError(HttpStatus status, String message) {
        this.status = status.value();
        this.error = status.getReasonPhrase();
        this.message = message;
        this.timestamp = System.currentTimeMillis();
    }

    public int getStatus() {
        return status;
    }

    public String getError() {
        return error;
    }

    public String getMessage() {
        return message;
    }

    public long getTimestamp() {
        return timestamp;
    }


}
