package com.marvellous.MarvellousFullstackPortal.controller;

import com.marvellous.MarvellousFullstackPortal.dto.AdmissionDecisionRequest;
import com.marvellous.MarvellousFullstackPortal.dto.AdmissionRequest;
import com.marvellous.MarvellousFullstackPortal.dto.AdmissionResponse;
import com.marvellous.MarvellousFullstackPortal.dto.OpenBatchResponse;
import com.marvellous.MarvellousFullstackPortal.service.AdmissionService;

import org.bson.types.ObjectId;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

// Role rules are defined in SecurityConfig:
//   STUDENT -> GET /admissions/batches, POST /admissions, GET /admissions/my
//   ADMIN   -> GET /admissions, PUT /admissions/{id}/approve|reject
@RestController
@RequestMapping("/admissions")
public class AdmissionController
{
    private final AdmissionService admissionService;

    @Autowired
    public AdmissionController(AdmissionService admissionService)
    {
        this.admissionService = admissionService;
    }

    // STUDENT: all batches (open ones first, full/closed ones marked)
    @GetMapping("/batches")
    public ResponseEntity<List<OpenBatchResponse>> getOpenBatches()
    {
        return new ResponseEntity<>(
                admissionService.getBatchesForStudents(), HttpStatus.OK);
    }

    // STUDENT: submit an admission application
    @PostMapping
    public ResponseEntity<AdmissionResponse> apply(
            Authentication authentication,
            @RequestBody AdmissionRequest request)
    {
        AdmissionResponse response =
                admissionService.apply(authentication.getName(), request);

        return new ResponseEntity<>(response, HttpStatus.CREATED);
    }

    // STUDENT: only the logged-in student's own applications
    @GetMapping("/my")
    public ResponseEntity<List<AdmissionResponse>> getMyApplications(
            Authentication authentication)
    {
        return new ResponseEntity<>(
                admissionService.getMyApplications(authentication.getName()),
                HttpStatus.OK);
    }

    // ADMIN: all applications
    @GetMapping
    public ResponseEntity<List<AdmissionResponse>> getAllApplications()
    {
        return new ResponseEntity<>(
                admissionService.getAllApplications(), HttpStatus.OK);
    }

    // ADMIN: approve application (creates the Student record)
    @PutMapping("/{id}/approve")
    public ResponseEntity<AdmissionResponse> approve(
            Authentication authentication,
            @PathVariable String id,
            @RequestBody(required = false) AdmissionDecisionRequest request)
    {
        AdmissionResponse response = admissionService.approve(
                parseId(id),
                authentication.getName(),
                request == null ? null : request.getRemarks());

        return new ResponseEntity<>(response, HttpStatus.OK);
    }

    // ADMIN: reject application
    @PutMapping("/{id}/reject")
    public ResponseEntity<AdmissionResponse> reject(
            Authentication authentication,
            @PathVariable String id,
            @RequestBody(required = false) AdmissionDecisionRequest request)
    {
        AdmissionResponse response = admissionService.reject(
                parseId(id),
                authentication.getName(),
                request == null ? null : request.getRemarks());

        return new ResponseEntity<>(response, HttpStatus.OK);
    }

    private ObjectId parseId(String id)
    {
        if(!ObjectId.isValid(id))
            throw new IllegalArgumentException("Invalid application ID");

        return new ObjectId(id);
    }
}
