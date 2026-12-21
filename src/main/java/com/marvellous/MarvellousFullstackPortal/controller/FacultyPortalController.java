package com.marvellous.MarvellousFullstackPortal.controller;

import com.marvellous.MarvellousFullstackPortal.Entity.Attendance;
import com.marvellous.MarvellousFullstackPortal.Entity.Faculty;
import com.marvellous.MarvellousFullstackPortal.Entity.Student;
import com.marvellous.MarvellousFullstackPortal.dto.FacultyAttendanceRequest;
import com.marvellous.MarvellousFullstackPortal.dto.FacultyBatchResponse;
import com.marvellous.MarvellousFullstackPortal.service.FacultyPortalService;

import org.bson.types.ObjectId;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

// FACULTY only (see SecurityConfig). Every method works on the logged-in
// faculty member's own data - there is no faculty id in any URL or body.
@RestController
@RequestMapping("/faculty-portal")
public class FacultyPortalController
{
    private final FacultyPortalService facultyPortalService;

    @Autowired
    public FacultyPortalController(FacultyPortalService facultyPortalService)
    {
        this.facultyPortalService = facultyPortalService;
    }

    @GetMapping("/me")
    public ResponseEntity<Faculty> getProfile(Authentication authentication)
    {
        return new ResponseEntity<>(
                facultyPortalService.getProfile(authentication.getName()),
                HttpStatus.OK);
    }

    @GetMapping("/batches")
    public ResponseEntity<List<FacultyBatchResponse>> getMyBatches(
            Authentication authentication)
    {
        return new ResponseEntity<>(
                facultyPortalService.getMyBatches(authentication.getName()),
                HttpStatus.OK);
    }

    @GetMapping("/batches/{batchId}/students")
    public ResponseEntity<List<Student>> getBatchStudents(
            Authentication authentication,
            @PathVariable String batchId)
    {
        return new ResponseEntity<>(
                facultyPortalService.getBatchStudents(
                        authentication.getName(), parseId(batchId)),
                HttpStatus.OK);
    }

    @GetMapping("/batches/{batchId}/attendance")
    public ResponseEntity<List<Attendance>> getBatchAttendance(
            Authentication authentication,
            @PathVariable String batchId)
    {
        return new ResponseEntity<>(
                facultyPortalService.getBatchAttendance(
                        authentication.getName(), parseId(batchId)),
                HttpStatus.OK);
    }

    @PostMapping("/attendance")
    public ResponseEntity<Attendance> markAttendance(
            Authentication authentication,
            @RequestBody FacultyAttendanceRequest request)
    {
        return new ResponseEntity<>(
                facultyPortalService.markAttendance(
                        authentication.getName(), request),
                HttpStatus.CREATED);
    }

    private ObjectId parseId(String id)
    {
        if(!ObjectId.isValid(id))
            throw new IllegalArgumentException("Invalid batch ID");

        return new ObjectId(id);
    }
}
