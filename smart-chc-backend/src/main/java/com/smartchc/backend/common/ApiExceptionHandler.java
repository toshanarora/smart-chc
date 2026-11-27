package com.smartchc.backend.common;

import jakarta.validation.ConstraintViolationException;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.dao.EmptyResultDataAccessException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.Map;

@RestControllerAdvice
public class ApiExceptionHandler {
    @ExceptionHandler(EmptyResultDataAccessException.class)
    public ResponseEntity<ApiError> notFound(EmptyResultDataAccessException ex) { return error(HttpStatus.NOT_FOUND,"The requested resource was not found",Map.of()); }

    @ExceptionHandler(DataIntegrityViolationException.class)
    public ResponseEntity<ApiError> dataConflict(DataIntegrityViolationException ex) { return error(HttpStatus.CONFLICT,"The request conflicts with existing data or a business constraint",Map.of()); }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<ApiError> invalidBody(MethodArgumentNotValidException ex) {
        Map<String,String> fields=new LinkedHashMap<>();
        ex.getBindingResult().getFieldErrors().forEach(e->fields.putIfAbsent(e.getField(),e.getDefaultMessage()));
        return error(HttpStatus.BAD_REQUEST,"Request validation failed",fields);
    }

    @ExceptionHandler({ConstraintViolationException.class,HttpMessageNotReadableException.class,IllegalArgumentException.class})
    public ResponseEntity<ApiError> invalidInput(Exception ex) { return error(HttpStatus.BAD_REQUEST,"Request contains invalid input",Map.of()); }

    private ResponseEntity<ApiError> error(HttpStatus status,String message,Map<String,String> fields) {
        return ResponseEntity.status(status).body(new ApiError(Instant.now(),status.value(),status.getReasonPhrase(),message,fields));
    }
    public record ApiError(Instant timestamp,int status,String error,String message,Map<String,String> fields) {}
}
