package com.marvellous.MarvellousFullstackPortal.controller;

import com.marvellous.MarvellousFullstackPortal.dto.StudentSummaryResponse;
import com.marvellous.MarvellousFullstackPortal.service.StudentPortalService;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

// STUDENT only (see SecurityConfig). Always the logged-in student's own data.
@RestController
@RequestMapping("/student-portal")
public class StudentPortalController
{
    private final StudentPortalService studentPortalService;

    @Autowired
    public StudentPortalController(StudentPortalService studentPortalService)
    {
        this.studentPortalService = studentPortalService;
    }

    @GetMapping("/summary")
    public ResponseEntity<StudentSummaryResponse> getSummary(
            Authentication authentication)
    {
        return new ResponseEntity<>(
                studentPortalService.getSummary(authentication.getName()),
                HttpStatus.OK);
    }
}
