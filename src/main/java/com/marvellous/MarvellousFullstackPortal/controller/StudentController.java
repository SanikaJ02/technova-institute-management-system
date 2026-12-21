
package com.marvellous.MarvellousFullstackPortal.controller;

import com.marvellous.MarvellousFullstackPortal.Entity.Student;
import com.marvellous.MarvellousFullstackPortal.service.StudentService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/student")
public class StudentController
{
    private final StudentService studentService;

    @Autowired
    public StudentController(StudentService studentService)
    {
        this.studentService=studentService;
    }

    // Students are never added directly: they register, apply for a batch
    // and are created when the admin approves the application
    // (see AdmissionService.approve).

    // R -> GET
    // http://localhost:8080/student
    @GetMapping
    public ResponseEntity<List<Student>> getAllStudents()
    {
        return new ResponseEntity<>(
                studentService.getAllStudents(), HttpStatus.OK);
    }

    @GetMapping("/batch/{batchId}")
    public ResponseEntity<List<Student>> getStudentsByBatchId(
            @PathVariable String batchId)
    {
        return new ResponseEntity<>(
                studentService.getStudentsByBatchId(
                        new org.bson.types.ObjectId(batchId)),
                HttpStatus.OK);
    }

    // DELETE - Student
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteStudent(@PathVariable String id)
    {
        studentService.deleteStudent(id);

        return ResponseEntity.noContent().build();
    }
}
