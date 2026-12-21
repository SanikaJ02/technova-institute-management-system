package com.marvellous.MarvellousFullstackPortal.service;

import com.marvellous.MarvellousFullstackPortal.Entity.Attendance;
import com.marvellous.MarvellousFullstackPortal.Entity.BatchEntry;
import com.marvellous.MarvellousFullstackPortal.Entity.Faculty;
import com.marvellous.MarvellousFullstackPortal.Entity.Role;
import com.marvellous.MarvellousFullstackPortal.Entity.User;
import com.marvellous.MarvellousFullstackPortal.Repository.BatchEntryRepository;
import com.marvellous.MarvellousFullstackPortal.Repository.FacultyRepository;
import com.marvellous.MarvellousFullstackPortal.Repository.StudentRepository;
import com.marvellous.MarvellousFullstackPortal.Repository.UserRepository;
import com.marvellous.MarvellousFullstackPortal.dto.FacultyAttendanceRequest;
import com.marvellous.MarvellousFullstackPortal.exception.ResourceNotFoundException;

import org.bson.types.ObjectId;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

// Ownership rules: a faculty member only reaches their own batches
class FacultyPortalServiceTest
{
    private static final String EMAIL = "anita@institute.com";

    private UserRepository userRepository;
    private FacultyRepository facultyRepository;
    private BatchEntryRepository batchRepository;
    private StudentRepository studentRepository;
    private AttendanceService attendanceService;
    private FacultyPortalService service;

    private Faculty anita;
    private BatchEntry myBatch;
    private BatchEntry otherFacultysBatch;

    @BeforeEach
    void setUp()
    {
        userRepository = mock(UserRepository.class);
        facultyRepository = mock(FacultyRepository.class);
        batchRepository = mock(BatchEntryRepository.class);
        studentRepository = mock(StudentRepository.class);
        attendanceService = mock(AttendanceService.class);

        service = new FacultyPortalService(userRepository, facultyRepository,
                batchRepository, studentRepository, attendanceService);

        anita = new Faculty();
        anita.setId(new ObjectId());
        anita.setName("Anita");

        User login = new User();
        login.setEmail(EMAIL);
        login.setRole(Role.FACULTY);
        login.setReferenceId(anita.getId());

        when(userRepository.findByEmail(EMAIL)).thenReturn(Optional.of(login));
        when(facultyRepository.findById(anita.getId())).thenReturn(Optional.of(anita));

        myBatch = new BatchEntry();
        myBatch.setId(new ObjectId());
        myBatch.setFacultyId(anita.getId());

        otherFacultysBatch = new BatchEntry();
        otherFacultysBatch.setId(new ObjectId());
        otherFacultysBatch.setFacultyId(new ObjectId());

        when(batchRepository.findById(myBatch.getId())).thenReturn(Optional.of(myBatch));
        when(batchRepository.findById(otherFacultysBatch.getId()))
                .thenReturn(Optional.of(otherFacultysBatch));
    }

    @Test
    void facultyCannotSeeStudentsOfAnotherFacultysBatch()
    {
        assertThrows(ResourceNotFoundException.class,
                () -> service.getBatchStudents(EMAIL, otherFacultysBatch.getId()));

        verify(studentRepository, never()).findByBatchId(any());
    }

    @Test
    void facultyCannotSeeAttendanceOfAnotherFacultysBatch()
    {
        assertThrows(ResourceNotFoundException.class,
                () -> service.getBatchAttendance(EMAIL, otherFacultysBatch.getId()));

        verify(attendanceService, never()).getAttendanceByBatch(any());
    }

    @Test
    void facultyCannotMarkAttendanceForAnotherFacultysBatch()
    {
        FacultyAttendanceRequest request = new FacultyAttendanceRequest();
        request.setBatchId(otherFacultysBatch.getId());
        request.setDate(LocalDate.now());
        request.setRecords(List.of());

        assertThrows(ResourceNotFoundException.class,
                () -> service.markAttendance(EMAIL, request));

        verify(attendanceService, never()).markAttendance(any());
    }

    @Test
    void attendanceIsAlwaysMarkedAsTheLoggedInFaculty()
    {
        when(attendanceService.markAttendance(any(Attendance.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));

        FacultyAttendanceRequest request = new FacultyAttendanceRequest();
        request.setBatchId(myBatch.getId());
        request.setDate(LocalDate.now());
        request.setRecords(List.of());

        service.markAttendance(EMAIL, request);

        ArgumentCaptor<Attendance> saved = ArgumentCaptor.forClass(Attendance.class);
        verify(attendanceService).markAttendance(saved.capture());

        assertEquals(anita.getId(), saved.getValue().getFacultyId());
        assertEquals(myBatch.getId(), saved.getValue().getBatchId());
    }

    @Test
    void aStudentAccountIsNotAFaculty()
    {
        User student = new User();
        student.setEmail("sam@student.com");
        student.setRole(Role.STUDENT);
        student.setReferenceId(new ObjectId());

        when(userRepository.findByEmail("sam@student.com")).thenReturn(Optional.of(student));

        assertThrows(ResourceNotFoundException.class,
                () -> service.getMyBatches("sam@student.com"));
    }
}
