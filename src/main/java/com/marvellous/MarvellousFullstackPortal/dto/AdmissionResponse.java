package com.marvellous.MarvellousFullstackPortal.dto;

import com.marvellous.MarvellousFullstackPortal.Entity.AdmissionStatus;
import lombok.Getter;
import lombok.Setter;
import org.bson.types.ObjectId;

import java.time.Instant;
import java.time.LocalDate;

// Application together with the details of the selected batch
@Getter
@Setter
public class AdmissionResponse
{
    private ObjectId id;

    private ObjectId batchId;
    private String batchName;
    private int batchFees;
    private String facultyName;
    private String batchSchedule;
    private LocalDate batchStartDate;
    private String batchDuration;
    private String batchSyllabus;

    // Set after approval (academic Student record)
    private ObjectId studentId;

    private String fullName;
    private String email;
    private String mobile;
    private LocalDate dateOfBirth;
    private String address;
    private String qualification;

    private AdmissionStatus status;
    private Instant submittedAt;
    private Instant reviewedAt;
    private String remarks;
}
