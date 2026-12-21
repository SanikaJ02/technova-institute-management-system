package com.marvellous.MarvellousFullstackPortal.service;

import com.marvellous.MarvellousFullstackPortal.Entity.AdmissionApplication;
import com.marvellous.MarvellousFullstackPortal.Entity.AdmissionStatus;
import com.marvellous.MarvellousFullstackPortal.Entity.BatchEntry;
import com.marvellous.MarvellousFullstackPortal.Entity.Role;
import com.marvellous.MarvellousFullstackPortal.Entity.Student;
import com.marvellous.MarvellousFullstackPortal.Entity.User;
import com.marvellous.MarvellousFullstackPortal.Repository.AdmissionRepository;
import com.marvellous.MarvellousFullstackPortal.Repository.BatchEntryRepository;
import com.marvellous.MarvellousFullstackPortal.Repository.FacultyRepository;
import com.marvellous.MarvellousFullstackPortal.Repository.StudentRepository;
import com.marvellous.MarvellousFullstackPortal.Repository.UserRepository;
import com.marvellous.MarvellousFullstackPortal.dto.AdmissionRequest;

import org.bson.types.ObjectId;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

// Admission flow: Pending -> Approved / Rejected
class AdmissionServiceTest
{
    private AdmissionRepository admissionRepository;
    private BatchEntryRepository batchRepository;
    private StudentRepository studentRepository;
    private UserRepository userRepository;
    private AdmissionService service;

    private User applicant;
    private BatchEntry batch;
    private AdmissionApplication pending;

    @BeforeEach
    void setUp()
    {
        admissionRepository = mock(AdmissionRepository.class);
        batchRepository = mock(BatchEntryRepository.class);
        studentRepository = mock(StudentRepository.class);
        userRepository = mock(UserRepository.class);

        service = new AdmissionService(admissionRepository, batchRepository,
                mock(FacultyRepository.class), studentRepository, userRepository);

        applicant = new User();
        applicant.setId(new ObjectId());
        applicant.setName("Sam");
        applicant.setEmail("sam@student.com");
        applicant.setRole(Role.STUDENT);

        batch = new BatchEntry();
        batch.setId(new ObjectId());
        batch.setName("Python");
        batch.setFees(18000);
        batch.setAdmissionOpen(true);

        pending = new AdmissionApplication();
        pending.setId(new ObjectId());
        pending.setUserId(applicant.getId());
        pending.setBatchId(batch.getId());
        pending.setFullName("Sam Patil");
        pending.setMobile("9876543210");
        pending.setStatus(AdmissionStatus.PENDING);

        when(userRepository.findByEmail("sam@student.com")).thenReturn(Optional.of(applicant));
        when(userRepository.findById(applicant.getId())).thenReturn(Optional.of(applicant));
        when(batchRepository.findById(batch.getId())).thenReturn(Optional.of(batch));
        when(batchRepository.findAllById(any())).thenReturn(List.of(batch));
        when(admissionRepository.findById(pending.getId())).thenReturn(Optional.of(pending));
        when(admissionRepository.save(any(AdmissionApplication.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));
    }

    @Test
    void approvingCreatesTheStudentAndLinksTheLogin()
    {
        ObjectId newStudentId = new ObjectId();

        when(studentRepository.findByEmail("sam@student.com")).thenReturn(Optional.empty());
        when(studentRepository.save(any(Student.class))).thenAnswer(invocation ->
        {
            Student student = invocation.getArgument(0);
            student.setId(newStudentId);
            return student;
        });

        service.approve(pending.getId(), "admin@institute.com", "Welcome");

        assertEquals(AdmissionStatus.APPROVED, pending.getStatus());
        assertEquals(newStudentId, pending.getStudentId());
        assertEquals("admin@institute.com", pending.getReviewedBy());
        assertNotNull(pending.getReviewedAt());

        // the login now points at the new Student record
        assertEquals(newStudentId, applicant.getReferenceId());
    }

    @Test
    void anApplicationCanOnlyBeDecidedOnce()
    {
        pending.setStatus(AdmissionStatus.APPROVED);

        assertThrows(IllegalArgumentException.class,
                () -> service.approve(pending.getId(), "admin@institute.com", null));
        assertThrows(IllegalArgumentException.class,
                () -> service.reject(pending.getId(), "admin@institute.com", null));

        verify(studentRepository, never()).save(any());
    }

    @Test
    void rejectingOnlyChangesTheStatus()
    {
        service.reject(pending.getId(), "admin@institute.com", "Incomplete details");

        assertEquals(AdmissionStatus.REJECTED, pending.getStatus());
        verify(studentRepository, never()).save(any());
    }

    @Test
    void studentCannotApplyToAClosedBatch()
    {
        batch.setAdmissionOpen(false);

        AdmissionRequest request = new AdmissionRequest();
        request.setBatchId(batch.getId());
        request.setFullName("Sam Patil");
        request.setMobile("9876543210");
        request.setDateOfBirth(LocalDate.of(2003, 5, 17));
        request.setAddress("Pune");
        request.setQualification("Bachelor's degree");

        IllegalArgumentException error = assertThrows(IllegalArgumentException.class,
                () -> service.apply("sam@student.com", request));

        // make sure it failed because the batch is closed, not for another reason
        assertTrue(error.getMessage().contains("closed"));
        verify(admissionRepository, never()).save(any());
    }
}
