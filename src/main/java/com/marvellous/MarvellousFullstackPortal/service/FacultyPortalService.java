package com.marvellous.MarvellousFullstackPortal.service;

import com.marvellous.MarvellousFullstackPortal.Entity.Attendance;
import com.marvellous.MarvellousFullstackPortal.Entity.BatchEntry;
import com.marvellous.MarvellousFullstackPortal.Entity.Faculty;
import com.marvellous.MarvellousFullstackPortal.Entity.Role;
import com.marvellous.MarvellousFullstackPortal.Entity.Student;
import com.marvellous.MarvellousFullstackPortal.Entity.User;
import com.marvellous.MarvellousFullstackPortal.Repository.BatchEntryRepository;
import com.marvellous.MarvellousFullstackPortal.Repository.FacultyRepository;
import com.marvellous.MarvellousFullstackPortal.Repository.StudentRepository;
import com.marvellous.MarvellousFullstackPortal.Repository.UserRepository;
import com.marvellous.MarvellousFullstackPortal.dto.FacultyAttendanceRequest;
import com.marvellous.MarvellousFullstackPortal.dto.FacultyBatchResponse;
import com.marvellous.MarvellousFullstackPortal.exception.ResourceNotFoundException;

import org.bson.types.ObjectId;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;

// Everything a logged-in FACULTY member can see or do.
// The faculty identity ALWAYS comes from the login (JWT -> email -> User ->
// referenceId). It is never read from the request, so a faculty member can
// only reach their own batches, students and attendance.
@Service
public class FacultyPortalService
{
    private final UserRepository userRepository;
    private final FacultyRepository facultyRepository;
    private final BatchEntryRepository batchEntryRepository;
    private final StudentRepository studentRepository;
    private final AttendanceService attendanceService;

    @Autowired
    public FacultyPortalService(UserRepository userRepository,
                                FacultyRepository facultyRepository,
                                BatchEntryRepository batchEntryRepository,
                                StudentRepository studentRepository,
                                AttendanceService attendanceService)
    {
        this.userRepository = userRepository;
        this.facultyRepository = facultyRepository;
        this.batchEntryRepository = batchEntryRepository;
        this.studentRepository = studentRepository;
        this.attendanceService = attendanceService;
    }

    public Faculty getProfile(String accountEmail)
    {
        return currentFaculty(accountEmail);
    }

    public List<FacultyBatchResponse> getMyBatches(String accountEmail)
    {
        Faculty faculty = currentFaculty(accountEmail);

        List<BatchEntry> batches = new ArrayList<>(
                batchEntryRepository.findByFacultyId(faculty.getId()));

        batches.sort(Comparator.comparing(
                batch -> batch.getName() == null ? "" : batch.getName().toLowerCase()));

        List<FacultyBatchResponse> responses = new ArrayList<>();

        for(BatchEntry batch : batches)
        {
            FacultyBatchResponse response = new FacultyBatchResponse();

            response.setId(batch.getId());
            response.setName(batch.getName());
            response.setFees(batch.getFees());
            response.setStudentCount(
                    studentRepository.findByBatchId(batch.getId()).size());
            response.setSchedule(batch.getSchedule());
            response.setStartDate(batch.getStartDate());
            response.setDuration(batch.getDuration());
            response.setSyllabus(batch.getSyllabus());

            responses.add(response);
        }

        return responses;
    }

    public List<Student> getBatchStudents(String accountEmail, ObjectId batchId)
    {
        ownedBatch(currentFaculty(accountEmail), batchId);

        List<Student> students =
                new ArrayList<>(studentRepository.findByBatchId(batchId));

        students.sort(Comparator.comparing(
                student -> student.getName() == null ? "" : student.getName().toLowerCase()));

        return students;
    }

    public List<Attendance> getBatchAttendance(String accountEmail, ObjectId batchId)
    {
        ownedBatch(currentFaculty(accountEmail), batchId);

        return attendanceService.getAttendanceByBatch(batchId);
    }

    public Attendance markAttendance(String accountEmail,
                                     FacultyAttendanceRequest request)
    {
        if(request == null)
            throw new IllegalArgumentException("Attendance details are required");

        if(request.getBatchId() == null)
            throw new IllegalArgumentException("Batch ID is required");

        Faculty faculty = currentFaculty(accountEmail);

        ownedBatch(faculty, request.getBatchId());

        Attendance attendance = new Attendance();

        attendance.setBatchId(request.getBatchId());
        // Taken from the login, never from the client
        attendance.setFacultyId(faculty.getId());
        attendance.setDate(request.getDate());
        attendance.setRecords(request.getRecords());

        // Reuses the existing rules: students must belong to the batch,
        // no duplicate dates, PRESENT / ABSENT only
        return attendanceService.markAttendance(attendance);
    }

    // ---------------------------------------------------------------

    private Faculty currentFaculty(String accountEmail)
    {
        if(accountEmail == null || accountEmail.isBlank())
            throw new ResourceNotFoundException("Faculty account not found");

        User user = userRepository
                .findByEmail(accountEmail.trim().toLowerCase())
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Faculty account not found"));

        if(user.getRole() != Role.FACULTY || user.getReferenceId() == null)
            throw new ResourceNotFoundException("Faculty account not found");

        return facultyRepository.findById(user.getReferenceId())
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Faculty record not found"));
    }

    // A batch that belongs to somebody else answers "not found" so that
    // other faculty cannot even tell whether it exists
    private BatchEntry ownedBatch(Faculty faculty, ObjectId batchId)
    {
        if(batchId == null)
            throw new IllegalArgumentException("Batch ID is required");

        BatchEntry batch = batchEntryRepository.findById(batchId)
                .orElseThrow(() -> new ResourceNotFoundException("Batch not found"));

        if(batch.getFacultyId() == null ||
                !batch.getFacultyId().equals(faculty.getId()))
            throw new ResourceNotFoundException("Batch not found");

        return batch;
    }
}
