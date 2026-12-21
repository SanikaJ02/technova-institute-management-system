package com.marvellous.MarvellousFullstackPortal.service;

import com.marvellous.MarvellousFullstackPortal.Entity.AdmissionApplication;
import com.marvellous.MarvellousFullstackPortal.Entity.AdmissionStatus;
import com.marvellous.MarvellousFullstackPortal.Entity.BatchEntry;
import com.marvellous.MarvellousFullstackPortal.Entity.Faculty;
import com.marvellous.MarvellousFullstackPortal.Entity.Role;
import com.marvellous.MarvellousFullstackPortal.Entity.Student;
import com.marvellous.MarvellousFullstackPortal.Entity.User;
import com.marvellous.MarvellousFullstackPortal.Repository.AdmissionRepository;
import com.marvellous.MarvellousFullstackPortal.Repository.BatchEntryRepository;
import com.marvellous.MarvellousFullstackPortal.Repository.FacultyRepository;
import com.marvellous.MarvellousFullstackPortal.Repository.StudentRepository;
import com.marvellous.MarvellousFullstackPortal.Repository.UserRepository;
import com.marvellous.MarvellousFullstackPortal.dto.AdmissionRequest;
import com.marvellous.MarvellousFullstackPortal.dto.AdmissionResponse;
import com.marvellous.MarvellousFullstackPortal.dto.OpenBatchResponse;
import com.marvellous.MarvellousFullstackPortal.exception.ResourceNotFoundException;

import org.bson.types.ObjectId;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.regex.Pattern;

@Service
public class AdmissionService
{
    private static final Pattern MOBILE_PATTERN =
            Pattern.compile("^\\+?[0-9][0-9\\s-]{6,17}$");

    private static final int MAX_REMARKS_LENGTH = 500;

    private final AdmissionRepository admissionRepository;
    private final BatchEntryRepository batchEntryRepository;
    private final FacultyRepository facultyRepository;
    private final StudentRepository studentRepository;
    private final UserRepository userRepository;

    @Autowired
    public AdmissionService(AdmissionRepository admissionRepository,
                            BatchEntryRepository batchEntryRepository,
                            FacultyRepository facultyRepository,
                            StudentRepository studentRepository,
                            UserRepository userRepository)
    {
        this.admissionRepository = admissionRepository;
        this.batchEntryRepository = batchEntryRepository;
        this.facultyRepository = facultyRepository;
        this.studentRepository = studentRepository;
        this.userRepository = userRepository;
    }

    // ---------------------------------------------------------------
    // Student side
    // ---------------------------------------------------------------

    // Every batch the student can see: open batches first, then full/closed
    // ones (shown as "Batch full" - they cannot be applied to)
    public List<OpenBatchResponse> getBatchesForStudents()
    {
        List<BatchEntry> allBatches = new ArrayList<>(batchEntryRepository.findAll());

        allBatches.sort(
                Comparator.comparing(BatchEntry::isAdmissionOpen).reversed()
                        .thenComparing(
                                batch -> batch.getName() == null
                                        ? "" : batch.getName().toLowerCase()));

        Map<ObjectId, String> facultyNames = loadFacultyNames(allBatches);

        List<OpenBatchResponse> responses = new ArrayList<>();

        for(BatchEntry batch : allBatches)
        {
            OpenBatchResponse response = new OpenBatchResponse();

            response.setId(batch.getId());
            response.setName(batch.getName());
            response.setFees(batch.getFees());
            response.setFacultyName(facultyNames.get(batch.getFacultyId()));
            response.setAdmissionOpen(batch.isAdmissionOpen());
            response.setSchedule(batch.getSchedule());
            response.setStartDate(batch.getStartDate());
            response.setDuration(batch.getDuration());
            response.setSyllabus(batch.getSyllabus());

            responses.add(response);
        }

        return responses;
    }

    // Submit an admission application for the logged-in student account
    public AdmissionResponse apply(String accountEmail, AdmissionRequest request)
    {
        User user = findStudentAccount(accountEmail);

        if(request == null)
            throw new IllegalArgumentException("Application details are required");

        // A Student record holds exactly one batch, so an account that is
        // already enrolled (or admitted) cannot apply again
        if(user.getReferenceId() != null ||
                admissionRepository.existsByUserIdAndStatus(
                        user.getId(), AdmissionStatus.APPROVED))
            throw new IllegalArgumentException(
                    "You are already enrolled in a batch");

        validateRequest(request);

        BatchEntry batch = batchEntryRepository.findById(request.getBatchId())
                .orElseThrow(() -> new IllegalArgumentException("Batch not found"));

        if(!batch.isAdmissionOpen())
            throw new IllegalArgumentException(
                    "Admissions are closed for this batch");

        if(admissionRepository.existsByUserIdAndBatchIdAndStatusIn(
                user.getId(),
                batch.getId(),
                List.of(AdmissionStatus.PENDING, AdmissionStatus.APPROVED)))
            throw new IllegalArgumentException(
                    "You already have an active application for this batch");

        AdmissionApplication application = new AdmissionApplication();

        application.setUserId(user.getId());
        application.setBatchId(batch.getId());

        application.setFullName(request.getFullName().trim());
        // Always the login email - never a value supplied by the client
        application.setEmail(user.getEmail());
        application.setMobile(request.getMobile().trim());
        application.setDateOfBirth(request.getDateOfBirth());
        application.setAddress(request.getAddress().trim());
        application.setQualification(request.getQualification().trim());

        application.setStatus(AdmissionStatus.PENDING);
        application.setSubmittedAt(Instant.now());

        AdmissionApplication saved = admissionRepository.save(application);

        return toResponses(List.of(saved)).get(0);
    }

    // Applications of the logged-in student only
    public List<AdmissionResponse> getMyApplications(String accountEmail)
    {
        User user = findStudentAccount(accountEmail);

        return toResponses(admissionRepository.findByUserId(user.getId()));
    }

    // ---------------------------------------------------------------
    // Admin side
    // ---------------------------------------------------------------

    public List<AdmissionResponse> getAllApplications()
    {
        return toResponses(admissionRepository.findAll());
    }

    // Approve: create the Student record, link it to the account and batch
    public AdmissionResponse approve(ObjectId applicationId,
                                     String adminEmail,
                                     String remarks)
    {
        AdmissionApplication application = findPendingApplication(applicationId);

        String cleanRemarks = cleanRemarks(remarks);

        User user = userRepository.findById(application.getUserId())
                .orElseThrow(() -> new IllegalArgumentException(
                        "The applicant account no longer exists"));

        if(user.getReferenceId() != null)
            throw new IllegalArgumentException(
                    "This applicant is already enrolled as a student");

        BatchEntry batch = batchEntryRepository.findById(application.getBatchId())
                .orElseThrow(() -> new IllegalArgumentException(
                        "The selected batch no longer exists"));

        // Never create a duplicate Student record
        if(studentRepository.findByEmail(user.getEmail()).isPresent())
            throw new IllegalArgumentException(
                    "A student record with this email already exists");

        Student student = new Student();

        student.setName(application.getFullName());
        student.setEmail(user.getEmail());
        student.setPhone(application.getMobile());
        student.setBatchId(batch.getId());

        Student savedStudent = studentRepository.save(student);

        try
        {
            user.setReferenceId(savedStudent.getId());
            userRepository.save(user);

            application.setStatus(AdmissionStatus.APPROVED);
            application.setStudentId(savedStudent.getId());
            application.setReviewedAt(Instant.now());
            application.setReviewedBy(adminEmail);
            application.setRemarks(cleanRemarks);

            admissionRepository.save(application);
        }
        catch(RuntimeException exception)
        {
            // MongoDB writes here are not transactional - undo what was done
            // so no half-approved data is left behind
            try
            {
                user.setReferenceId(null);
                userRepository.save(user);
            }
            catch(RuntimeException ignored)
            {
            }

            try
            {
                studentRepository.deleteById(savedStudent.getId());
            }
            catch(RuntimeException ignored)
            {
            }

            throw exception;
        }

        return toResponses(List.of(application)).get(0);
    }

    // Reject: only the status changes, the student sees it on the dashboard
    public AdmissionResponse reject(ObjectId applicationId,
                                    String adminEmail,
                                    String remarks)
    {
        AdmissionApplication application = findPendingApplication(applicationId);

        // Validate first so nothing is changed when the remarks are invalid
        String cleanRemarks = cleanRemarks(remarks);

        application.setStatus(AdmissionStatus.REJECTED);
        application.setReviewedAt(Instant.now());
        application.setReviewedBy(adminEmail);
        application.setRemarks(cleanRemarks);

        AdmissionApplication saved = admissionRepository.save(application);

        return toResponses(List.of(saved)).get(0);
    }

    // ---------------------------------------------------------------
    // Helpers
    // ---------------------------------------------------------------

    private User findStudentAccount(String accountEmail)
    {
        if(accountEmail == null || accountEmail.isBlank())
            throw new IllegalArgumentException("Account not found");

        User user = userRepository
                .findByEmail(accountEmail.trim().toLowerCase())
                .orElseThrow(() -> new IllegalArgumentException("Account not found"));

        if(user.getRole() != Role.STUDENT)
            throw new IllegalArgumentException(
                    "Only student accounts can use this feature");

        return user;
    }

    private AdmissionApplication findPendingApplication(ObjectId applicationId)
    {
        if(applicationId == null)
            throw new IllegalArgumentException("Application ID is required");

        AdmissionApplication application =
                admissionRepository.findById(applicationId)
                        .orElseThrow(() -> new ResourceNotFoundException(
                                "Admission application not found"));

        if(application.getStatus() != AdmissionStatus.PENDING)
            throw new IllegalArgumentException(
                    "Only pending applications can be approved or rejected");

        return application;
    }

    private String cleanRemarks(String remarks)
    {
        if(remarks == null || remarks.isBlank())
            return null;

        String trimmed = remarks.trim();

        if(trimmed.length() > MAX_REMARKS_LENGTH)
            throw new IllegalArgumentException(
                    "Remarks must not exceed " + MAX_REMARKS_LENGTH + " characters");

        return trimmed;
    }

    private void validateRequest(AdmissionRequest request)
    {
        if(request.getBatchId() == null)
            throw new IllegalArgumentException("Batch ID is required");

        if(request.getFullName() == null || request.getFullName().isBlank())
            throw new IllegalArgumentException("Full name is required");

        if(request.getFullName().trim().length() > 100)
            throw new IllegalArgumentException(
                    "Full name must not exceed 100 characters");

        if(request.getMobile() == null || request.getMobile().isBlank())
            throw new IllegalArgumentException("Mobile number is required");

        if(!MOBILE_PATTERN.matcher(request.getMobile().trim()).matches())
            throw new IllegalArgumentException("Enter a valid mobile number");

        if(request.getDateOfBirth() == null)
            throw new IllegalArgumentException("Date of birth is required");

        if(!request.getDateOfBirth().isBefore(LocalDate.now()) ||
                request.getDateOfBirth().isBefore(LocalDate.of(1900, 1, 1)))
            throw new IllegalArgumentException("Enter a valid date of birth");

        if(request.getAddress() == null || request.getAddress().isBlank())
            throw new IllegalArgumentException("Address is required");

        if(request.getAddress().trim().length() > 500)
            throw new IllegalArgumentException(
                    "Address must not exceed 500 characters");

        if(request.getQualification() == null ||
                request.getQualification().isBlank())
            throw new IllegalArgumentException(
                    "Educational qualification is required");

        if(request.getQualification().trim().length() > 100)
            throw new IllegalArgumentException(
                    "Qualification must not exceed 100 characters");
    }

    // Faculty id -> faculty name (only the name is ever exposed)
    private Map<ObjectId, String> loadFacultyNames(List<BatchEntry> batches)
    {
        Set<ObjectId> facultyIds = new HashSet<>();

        for(BatchEntry batch : batches)
        {
            if(batch.getFacultyId() != null)
                facultyIds.add(batch.getFacultyId());
        }

        Map<ObjectId, String> names = new HashMap<>();

        for(Faculty faculty : facultyRepository.findAllById(facultyIds))
        {
            names.put(faculty.getId(), faculty.getName());
        }

        return names;
    }

    // Applications -> responses (newest first), batch data loaded once
    private List<AdmissionResponse> toResponses(
            List<AdmissionApplication> applications)
    {
        Set<ObjectId> batchIds = new HashSet<>();

        for(AdmissionApplication application : applications)
        {
            if(application.getBatchId() != null)
                batchIds.add(application.getBatchId());
        }

        Map<ObjectId, BatchEntry> batches = new HashMap<>();

        for(BatchEntry batch : batchEntryRepository.findAllById(batchIds))
        {
            batches.put(batch.getId(), batch);
        }

        Map<ObjectId, String> facultyNames =
                loadFacultyNames(new ArrayList<>(batches.values()));

        List<AdmissionApplication> sorted = new ArrayList<>(applications);

        sorted.sort(Comparator.comparing(
                AdmissionApplication::getSubmittedAt,
                Comparator.nullsLast(Comparator.reverseOrder())));

        List<AdmissionResponse> responses = new ArrayList<>();

        for(AdmissionApplication application : sorted)
        {
            AdmissionResponse response = new AdmissionResponse();

            response.setId(application.getId());
            response.setBatchId(application.getBatchId());
            response.setStudentId(application.getStudentId());

            BatchEntry batch = batches.get(application.getBatchId());

            if(batch != null)
            {
                response.setBatchName(batch.getName());
                response.setBatchFees(batch.getFees());
                response.setFacultyName(facultyNames.get(batch.getFacultyId()));
                response.setBatchSchedule(batch.getSchedule());
                response.setBatchStartDate(batch.getStartDate());
                response.setBatchDuration(batch.getDuration());
                response.setBatchSyllabus(batch.getSyllabus());
            }

            response.setFullName(application.getFullName());
            response.setEmail(application.getEmail());
            response.setMobile(application.getMobile());
            response.setDateOfBirth(application.getDateOfBirth());
            response.setAddress(application.getAddress());
            response.setQualification(application.getQualification());

            response.setStatus(application.getStatus());
            response.setSubmittedAt(application.getSubmittedAt());
            response.setReviewedAt(application.getReviewedAt());
            response.setRemarks(application.getRemarks());

            responses.add(response);
        }

        return responses;
    }
}
