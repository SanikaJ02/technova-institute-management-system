
package com.marvellous.MarvellousFullstackPortal.controller;

import com.marvellous.MarvellousFullstackPortal.Entity.Faculty;
import com.marvellous.MarvellousFullstackPortal.dto.FacultyLoginRequest;
import com.marvellous.MarvellousFullstackPortal.service.FacultyService;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/faculty")
public class FacultyController
{
    private final FacultyService facultyService;

    @Autowired
    public FacultyController(FacultyService facultyService)
    {
        this.facultyService = facultyService;
    }

    // CREATE - POST
    @PostMapping
    public ResponseEntity<Faculty> addFaculty(@RequestBody Faculty faculty)
    {
        Faculty savedFaculty = facultyService.addFaculty(faculty);

        return new ResponseEntity<>(savedFaculty, HttpStatus.CREATED);
    }

    // READ - GET ALL
    @GetMapping
    public ResponseEntity<List<Faculty>> getAllFaculty()
    {
        return new ResponseEntity<>(
                facultyService.getAllFaculty(), HttpStatus.OK);
    }

    // READ - GET BY ID
    @GetMapping("/{id}")
    public ResponseEntity<Faculty> getFacultyById(@PathVariable String id)
    {
        Faculty faculty = facultyService.getFacultyById(id);

        return new ResponseEntity<>(faculty, HttpStatus.OK);
    }

    // UPDATE - PUT
    @PutMapping("/{id}")
    public ResponseEntity<Faculty> updateFaculty(@PathVariable String id,
                                                 @RequestBody Faculty faculty)
    {
        Faculty updatedFaculty = facultyService.updateFaculty(id, faculty);

        return new ResponseEntity<>(updatedFaculty, HttpStatus.OK);
    }

    // DELETE - DELETE
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteFaculty(@PathVariable String id)
    {
        facultyService.deleteFaculty(id);

        return ResponseEntity.noContent().build();
    }

    // ADMIN: ids of faculty members that already have a login
    @GetMapping("/logins")
    public ResponseEntity<List<String>> getFacultyWithLogin()
    {
        return new ResponseEntity<>(
                facultyService.getFacultyIdsWithLogin(), HttpStatus.OK);
    }

    // ADMIN: create the login (role FACULTY) with a temporary password
    @PostMapping("/{id}/login")
    public ResponseEntity<Void> createLogin(
            @PathVariable String id,
            @RequestBody FacultyLoginRequest request)
    {
        facultyService.createLogin(
                id, request == null ? null : request.getPassword());

        return new ResponseEntity<>(HttpStatus.CREATED);
    }

    // ADMIN: set a new temporary password for an existing faculty login
    @PutMapping("/{id}/login")
    public ResponseEntity<Void> resetLogin(
            @PathVariable String id,
            @RequestBody FacultyLoginRequest request)
    {
        facultyService.resetLoginPassword(
                id, request == null ? null : request.getPassword());

        return new ResponseEntity<>(HttpStatus.NO_CONTENT);
    }
}
