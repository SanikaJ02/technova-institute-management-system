package com.marvellous.MarvellousFullstackPortal.service;

import com.marvellous.MarvellousFullstackPortal.Entity.Attendance;
import com.marvellous.MarvellousFullstackPortal.Entity.Student;
import com.marvellous.MarvellousFullstackPortal.Repository.AttendanceRepository;
import com.marvellous.MarvellousFullstackPortal.Repository.BatchEntryRepository;
import com.marvellous.MarvellousFullstackPortal.Repository.StudentRepository;

import org.bson.types.ObjectId;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class AttendanceServiceTest
{
    private AttendanceRepository attendanceRepository;
    private BatchEntryRepository batchRepository;
    private StudentRepository studentRepository;
    private AttendanceService service;

    private final ObjectId batchId = new ObjectId();

    @BeforeEach
    void setUp()
    {
        attendanceRepository = mock(AttendanceRepository.class);
        batchRepository = mock(BatchEntryRepository.class);
        studentRepository = mock(StudentRepository.class);

        service = new AttendanceService(
                attendanceRepository, batchRepository, studentRepository);
    }

    private Attendance.StudentAttendance mark(ObjectId studentId, String status)
    {
        Attendance.StudentAttendance record = new Attendance.StudentAttendance();
        record.setStudentId(studentId);
        record.setStatus(status);
        return record;
    }

    private Student studentInBatch(ObjectId studentId, ObjectId studentBatchId)
    {
        Student student = new Student();
        student.setId(studentId);
        student.setBatchId(studentBatchId);

        when(studentRepository.findById(studentId)).thenReturn(Optional.of(student));

        return student;
    }

    @Test
    void attendanceForAFutureDateIsRejected()
    {
        Attendance attendance = new Attendance();
        attendance.setBatchId(batchId);
        attendance.setFacultyId(new ObjectId());
        attendance.setDate(LocalDate.now().plusDays(1));
        attendance.setRecords(List.of(mark(new ObjectId(), "PRESENT")));

        IllegalArgumentException error = assertThrows(IllegalArgumentException.class,
                () -> service.markAttendance(attendance));

        assertTrue(error.getMessage().contains("future"));
        verify(attendanceRepository, never()).save(any());
    }

    @Test
    void adminCanCorrectTheMarksOfASavedSession()
    {
        ObjectId studentId = new ObjectId();
        studentInBatch(studentId, batchId);

        Attendance saved = new Attendance();
        saved.setId(new ObjectId());
        saved.setBatchId(batchId);
        saved.setDate(LocalDate.now());
        saved.setRecords(List.of(mark(studentId, "PRESENT")));

        when(attendanceRepository.findById(saved.getId())).thenReturn(Optional.of(saved));
        when(attendanceRepository.save(any(Attendance.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));

        Attendance updated = service.updateAttendance(
                saved.getId(), List.of(mark(studentId, "ABSENT")));

        assertEquals("ABSENT", updated.getRecords().get(0).getStatus());
        // date and batch of the session never change
        assertEquals(batchId, updated.getBatchId());
        assertEquals(LocalDate.now(), updated.getDate());
    }

    @Test
    void correctionCannotAddAStudentFromAnotherBatch()
    {
        ObjectId outsider = new ObjectId();
        studentInBatch(outsider, new ObjectId());

        Attendance saved = new Attendance();
        saved.setId(new ObjectId());
        saved.setBatchId(batchId);
        saved.setRecords(List.of());

        when(attendanceRepository.findById(saved.getId())).thenReturn(Optional.of(saved));

        assertThrows(IllegalArgumentException.class,
                () -> service.updateAttendance(saved.getId(), List.of(mark(outsider, "PRESENT"))));

        verify(attendanceRepository, never()).save(any());
    }

    @Test
    void correctionRejectsAnUnknownStatus()
    {
        ObjectId studentId = new ObjectId();
        studentInBatch(studentId, batchId);

        Attendance saved = new Attendance();
        saved.setId(new ObjectId());
        saved.setBatchId(batchId);

        when(attendanceRepository.findById(saved.getId())).thenReturn(Optional.of(saved));

        assertThrows(IllegalArgumentException.class,
                () -> service.updateAttendance(saved.getId(), List.of(mark(studentId, "LATE"))));
    }
}
