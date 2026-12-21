
package com.marvellous.MarvellousFullstackPortal.service;

import com.marvellous.MarvellousFullstackPortal.Entity.Student;
import com.marvellous.MarvellousFullstackPortal.Entity.BatchEntry;
import com.marvellous.MarvellousFullstackPortal.Entity.User;
import com.marvellous.MarvellousFullstackPortal.Entity.Role;

import com.marvellous.MarvellousFullstackPortal.Repository.StudentRepository;
import com.marvellous.MarvellousFullstackPortal.Repository.BatchEntryRepository;
import com.marvellous.MarvellousFullstackPortal.Repository.PaymentRepository;
import com.marvellous.MarvellousFullstackPortal.Repository.AttendanceRepository;
import com.marvellous.MarvellousFullstackPortal.Repository.UserRepository;
import com.marvellous.MarvellousFullstackPortal.Repository.AdmissionRepository;
import com.marvellous.MarvellousFullstackPortal.Entity.AdmissionApplication;
import com.marvellous.MarvellousFullstackPortal.Entity.AdmissionStatus;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Optional;
import org.bson.types.ObjectId;

@Service
public class StudentService
{
    private final StudentRepository studentRepository;
    private final BatchEntryRepository batchEntryRepository;
    private final PaymentRepository paymentRepository;
    private final AttendanceRepository attendanceRepository;
    private final UserRepository userRepository;
    private final AdmissionRepository admissionRepository;

    @Autowired
    public StudentService(StudentRepository studentRepository,
                          BatchEntryRepository batchEntryRepository,
                          PaymentRepository paymentRepository,
                          AttendanceRepository attendanceRepository,
                          UserRepository userRepository,
                          AdmissionRepository admissionRepository)
    {
        this.studentRepository = studentRepository;
        this.batchEntryRepository = batchEntryRepository;
        this.paymentRepository = paymentRepository;
        this.attendanceRepository = attendanceRepository;
        this.userRepository = userRepository;
        this.admissionRepository = admissionRepository;
    }

    // Get All Students
    public List<Student> getAllStudents()
    {
        return studentRepository.findAll();
    }

    // Get Students By Batch ID
    public List<Student> getStudentsByBatchId(ObjectId batchId)
    {
        if(batchId == null)
            throw new IllegalArgumentException("Batch ID is required");

        if(!batchEntryRepository.existsById(batchId))
            throw new IllegalArgumentException("Batch not found");

        return studentRepository.findByBatchId(batchId);
    }

    // Delete Student
    public void deleteStudent(String id)
    {
        if(id == null || !ObjectId.isValid(id))
            throw new IllegalArgumentException("Invalid Student ID");

        ObjectId studentId = new ObjectId(id);

        if(!studentRepository.existsById(studentId))
            throw new IllegalArgumentException("Student not found");

        if(paymentRepository.existsByStudentId(studentId))
            throw new IllegalArgumentException(
                    "Cannot delete student because payment records exist");

        if(attendanceRepository.existsByRecordsStudentId(studentId))
            throw new IllegalArgumentException(
                    "Cannot delete student because attendance records exist");

        studentRepository.deleteById(studentId);

        // Keep the login account: only unlink it from the removed student
        // record, so the person can still sign in and apply again
        Optional<User> studentUser =
                userRepository.findByReferenceIdAndRole(
                        studentId, Role.STUDENT);

        studentUser.ifPresent(user ->
        {
            user.setReferenceId(null);
            userRepository.save(user);
        });

        // The approved application no longer describes a current enrolment
        for(AdmissionApplication application :
                admissionRepository.findByStudentId(studentId))
        {
            if(application.getStatus() == AdmissionStatus.APPROVED)
            {
                application.setStatus(AdmissionStatus.CANCELLED);
                application.setRemarks("Enrolment was removed by the institute");

                admissionRepository.save(application);
            }
        }
    }
}
