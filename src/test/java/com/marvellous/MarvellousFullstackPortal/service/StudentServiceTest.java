package com.marvellous.MarvellousFullstackPortal.service;

import com.marvellous.MarvellousFullstackPortal.Entity.AdmissionApplication;
import com.marvellous.MarvellousFullstackPortal.Entity.AdmissionStatus;
import com.marvellous.MarvellousFullstackPortal.Entity.Role;
import com.marvellous.MarvellousFullstackPortal.Entity.User;
import com.marvellous.MarvellousFullstackPortal.Repository.AdmissionRepository;
import com.marvellous.MarvellousFullstackPortal.Repository.AttendanceRepository;
import com.marvellous.MarvellousFullstackPortal.Repository.BatchEntryRepository;
import com.marvellous.MarvellousFullstackPortal.Repository.PaymentRepository;
import com.marvellous.MarvellousFullstackPortal.Repository.StudentRepository;
import com.marvellous.MarvellousFullstackPortal.Repository.UserRepository;

import org.bson.types.ObjectId;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class StudentServiceTest
{
    private StudentRepository studentRepository;
    private PaymentRepository paymentRepository;
    private AttendanceRepository attendanceRepository;
    private UserRepository userRepository;
    private AdmissionRepository admissionRepository;
    private StudentService service;

    private final ObjectId studentId = new ObjectId();

    @BeforeEach
    void setUp()
    {
        studentRepository = mock(StudentRepository.class);
        paymentRepository = mock(PaymentRepository.class);
        attendanceRepository = mock(AttendanceRepository.class);
        userRepository = mock(UserRepository.class);
        admissionRepository = mock(AdmissionRepository.class);

        service = new StudentService(studentRepository,
                mock(BatchEntryRepository.class), paymentRepository,
                attendanceRepository, userRepository, admissionRepository);

        when(studentRepository.existsById(studentId)).thenReturn(true);
    }

    @Test
    void deletingAStudentKeepsTheLoginAndCancelsTheApprovedApplication()
    {
        User login = new User();
        login.setId(new ObjectId());
        login.setRole(Role.STUDENT);
        login.setReferenceId(studentId);

        AdmissionApplication approved = new AdmissionApplication();
        approved.setStudentId(studentId);
        approved.setStatus(AdmissionStatus.APPROVED);

        when(userRepository.findByReferenceIdAndRole(studentId, Role.STUDENT))
                .thenReturn(Optional.of(login));
        when(admissionRepository.findByStudentId(studentId))
                .thenReturn(List.of(approved));

        service.deleteStudent(studentId.toHexString());

        verify(studentRepository).deleteById(studentId);

        // the login survives, unlinked, so the person can apply again
        verify(userRepository, never()).deleteById(any());
        verify(userRepository).save(login);
        assertNull(login.getReferenceId());

        verify(admissionRepository).save(approved);
        assertEquals(AdmissionStatus.CANCELLED, approved.getStatus());
    }

    @Test
    void aStudentWithPaymentsCannotBeDeleted()
    {
        when(paymentRepository.existsByStudentId(studentId)).thenReturn(true);

        assertThrows(IllegalArgumentException.class,
                () -> service.deleteStudent(studentId.toHexString()));

        verify(studentRepository, never()).deleteById(any());
    }
}
