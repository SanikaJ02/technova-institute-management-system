
package com.marvellous.MarvellousFullstackPortal.service;

import com.marvellous.MarvellousFullstackPortal.Entity.Attendance;
import com.marvellous.MarvellousFullstackPortal.Entity.BatchEntry;
import com.marvellous.MarvellousFullstackPortal.Entity.Student;
import com.marvellous.MarvellousFullstackPortal.Repository.AttendanceRepository;
import com.marvellous.MarvellousFullstackPortal.Repository.BatchEntryRepository;
import com.marvellous.MarvellousFullstackPortal.Repository.StudentRepository;
import com.marvellous.MarvellousFullstackPortal.exception.ResourceNotFoundException;
import org.bson.types.ObjectId;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.util.HashSet;
import java.util.List;
import java.util.Optional;
import java.util.Set;

@Service
public class AttendanceService
{
    private final AttendanceRepository attendanceRepository;
    private final BatchEntryRepository batchEntryRepository;
    private final StudentRepository studentRepository;

    @Autowired
    public AttendanceService(AttendanceRepository attendanceRepository, BatchEntryRepository batchEntryRepository, StudentRepository studentRepository)
    {
        this.attendanceRepository = attendanceRepository;
        this.batchEntryRepository = batchEntryRepository;
        this.studentRepository = studentRepository;
    }

    public Attendance markAttendance(Attendance attendance)
    {
        // Validate attendance details
        if(attendance == null)
            throw new IllegalArgumentException("Attendance details are required");

        if(attendance.getBatchId() == null)
            throw new IllegalArgumentException("Batch ID is required");

        if(attendance.getFacultyId() == null)
            throw new IllegalArgumentException("Faculty ID is required");

        if(attendance.getDate() == null)
            throw new IllegalArgumentException("Attendance date is required");

        // The UI blocks future dates, but the API must too
        if(attendance.getDate().isAfter(LocalDate.now()))
            throw new IllegalArgumentException(
                    "Attendance cannot be marked for a future date");

        if(attendance.getRecords() == null || attendance.getRecords().isEmpty())
            throw new IllegalArgumentException("Student attendance records are required");

        // 1. Check whether batch exists
        Optional<BatchEntry> batch = batchEntryRepository.findById(attendance.getBatchId());

        if(batch.isEmpty())
        {
            throw new IllegalArgumentException("Batch not found");
        }

        // 2. Check whether faculty is assigned to this batch
        if(batch.get().getFacultyId() == null || !batch.get().getFacultyId().equals(attendance.getFacultyId()))
        {
            throw new IllegalArgumentException("Faculty is not assigned to this batch");
        }

        // 3. Check whether attendance already exists
        if(attendanceRepository.findByBatchIdAndDate(attendance.getBatchId(), attendance.getDate()).isPresent())
        {
            throw new IllegalArgumentException("Attendance already marked for this batch and date");
        }

        // 4. Validate Student IDs and statuses
        validateRecords(attendance.getBatchId(), attendance.getRecords());

        //5. Save attendance
        return attendanceRepository.save(attendance);
    }

    // get all attendance records of batch
    public List<Attendance> getAttendanceByBatch(ObjectId batchId)
    {
        return attendanceRepository.findByBatchId(batchId);
    }

    //get attendance of a batch on a particular date
    public Attendance getAttendanceByBatchAndDate(ObjectId batchId, LocalDate date)
    {
        return attendanceRepository.findByBatchIdAndDate(batchId, date).orElse(null);
    }

    // ADMIN: correct a saved session (batch, faculty and date stay the same,
    // only the Present/Absent marks change)
    public Attendance updateAttendance(ObjectId id,
                                       List<Attendance.StudentAttendance> records)
    {
        if(id == null)
            throw new IllegalArgumentException("Attendance ID is required");

        if(records == null || records.isEmpty())
            throw new IllegalArgumentException("Student attendance records are required");

        Attendance existing = attendanceRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Attendance record not found"));

        validateRecords(existing.getBatchId(), records);

        existing.setRecords(records);

        return attendanceRepository.save(existing);
    }

    // Every student must exist, belong to the batch, appear once and be
    // marked PRESENT or ABSENT
    private void validateRecords(ObjectId batchId,
                                 List<Attendance.StudentAttendance> records)
    {
        Set<ObjectId> studentIds = new HashSet<>();

        for(Attendance.StudentAttendance record : records)
        {
            if(record == null || record.getStudentId() == null || !studentIds.add(record.getStudentId()))
            {
                throw new IllegalArgumentException("Invalid or duplicate student ID");
            }

            Optional<Student> student = studentRepository.findById(record.getStudentId());

            if(student.isEmpty() || !batchId.equals(student.get().getBatchId()))
            {
                throw new IllegalArgumentException("Student does not belong to this batch");
            }

            if(!"PRESENT".equals(record.getStatus()) && !"ABSENT".equals(record.getStatus()))
            {
                throw new IllegalArgumentException("Invalid attendance status");
            }
        }
    }
}
