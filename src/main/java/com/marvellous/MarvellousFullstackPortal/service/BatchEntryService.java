
package com.marvellous.MarvellousFullstackPortal.service;

import com.marvellous.MarvellousFullstackPortal.Entity.BatchEntry;
import com.marvellous.MarvellousFullstackPortal.Entity.Faculty;
import com.marvellous.MarvellousFullstackPortal.Repository.BatchEntryRepository;
import com.marvellous.MarvellousFullstackPortal.Repository.FacultyRepository;
import com.marvellous.MarvellousFullstackPortal.Repository.StudentRepository;
import com.marvellous.MarvellousFullstackPortal.Repository.AttendanceRepository;
import com.marvellous.MarvellousFullstackPortal.Repository.PaymentRepository;
import com.marvellous.MarvellousFullstackPortal.Repository.AdmissionRepository;

import org.bson.types.ObjectId;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Optional;

@Service
public class BatchEntryService
{
    private final BatchEntryRepository batchEntryRepository;
    private final FacultyRepository facultyRepository;
    private final StudentRepository studentRepository;
    private final AttendanceRepository attendanceRepository;
    private final PaymentRepository paymentRepository;
    private final AdmissionRepository admissionRepository;

    @Autowired
    public BatchEntryService(BatchEntryRepository batchEntryRepository,
                             FacultyRepository facultyRepository,
                             StudentRepository studentRepository,
                             AttendanceRepository attendanceRepository,
                             PaymentRepository paymentRepository,
                             AdmissionRepository admissionRepository)
    {
        this.batchEntryRepository = batchEntryRepository;
        this.facultyRepository = facultyRepository;
        this.studentRepository = studentRepository;
        this.attendanceRepository = attendanceRepository;
        this.paymentRepository = paymentRepository;
        this.admissionRepository = admissionRepository;
    }

    // Create or Update Batch
    public void saveEntry(BatchEntry batchEntry)
    {
        if(batchEntry == null)
            throw new IllegalArgumentException("Batch details are required");

        if(batchEntry.getName() == null ||
                batchEntry.getName().isBlank())
            throw new IllegalArgumentException("Batch name is required");

        if(batchEntry.getFees() <= 0)
            throw new IllegalArgumentException("Batch fees must be greater than zero");

        if(batchEntry.getFacultyId() != null &&
                !facultyRepository.existsById(batchEntry.getFacultyId()))
            throw new IllegalArgumentException("Faculty not found");

        batchEntry.setSchedule(cleanText(batchEntry.getSchedule(), 100, "Schedule"));
        batchEntry.setDuration(cleanText(batchEntry.getDuration(), 50, "Duration"));
        batchEntry.setSyllabus(cleanText(batchEntry.getSyllabus(), 4000, "Syllabus"));

        batchEntryRepository.save(batchEntry);
    }

    // Optional text field: blank -> null, too long -> error
    private String cleanText(String value, int maxLength, String label)
    {
        if(value == null || value.isBlank())
            return null;

        String trimmed = value.trim();

        if(trimmed.length() > maxLength)
            throw new IllegalArgumentException(
                    label + " must not exceed " + maxLength + " characters");

        return trimmed;
    }

    // Get All Batches
    public List<BatchEntry> getAll()
    {
        return batchEntryRepository.findAll();
    }

    // Find Batch By ID
    public Optional<BatchEntry> findById(ObjectId id)
    {
        return batchEntryRepository.findById(id);
    }

    // Delete Batch
    public void deleteById(ObjectId id)
    {
        if(id == null)
            throw new IllegalArgumentException("Batch ID is required");

        if(!batchEntryRepository.existsById(id))
            throw new IllegalArgumentException("Batch not found");

        if(studentRepository.existsByBatchId(id))
            throw new IllegalArgumentException(
                    "Cannot delete batch because students are enrolled in it");

        if(attendanceRepository.existsByBatchId(id))
            throw new IllegalArgumentException(
                    "Cannot delete batch because attendance records exist");

        if(paymentRepository.existsByBatchId(id))
            throw new IllegalArgumentException(
                    "Cannot delete batch because payment records exist");

        if(admissionRepository.existsByBatchId(id))
            throw new IllegalArgumentException(
                    "Cannot delete batch because admission applications exist");

        batchEntryRepository.deleteById(id);
    }

    // Open or Close Admissions For A Batch
    public BatchEntry setAdmissionOpen(ObjectId id, Boolean open)
    {
        if(id == null)
            throw new IllegalArgumentException("Batch ID is required");

        if(open == null)
            throw new IllegalArgumentException("Admission status is required");

        BatchEntry batch = batchEntryRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Batch not found"));

        batch.setAdmissionOpen(open);

        return batchEntryRepository.save(batch);
    }

    // Assign Faculty To Batch
    public boolean assignFaculty(ObjectId batchId, ObjectId facultyId)
    {
        Optional<BatchEntry> batch =
                batchEntryRepository.findById(batchId);

        Optional<Faculty> faculty =
                facultyRepository.findById(facultyId);

        if(batch.isPresent() && faculty.isPresent())
        {
            BatchEntry batchEntry = batch.get();

            batchEntry.setFacultyId(facultyId);

            batchEntryRepository.save(batchEntry);

            return true;
        }

        return false;
    }
}
