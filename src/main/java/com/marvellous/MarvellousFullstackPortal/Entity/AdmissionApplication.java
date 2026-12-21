package com.marvellous.MarvellousFullstackPortal.Entity;

import lombok.Getter;
import lombok.Setter;
import org.bson.types.ObjectId;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.Instant;
import java.time.LocalDate;

// An online admission application submitted by a student account.
// It is NOT an academic Student record - that is created only on approval.
@Document(collection = "AdmissionApplications")
@Getter
@Setter
public class AdmissionApplication
{
    @Id
    private ObjectId id;

    // Login account (User) that submitted the application
    private ObjectId userId;

    // Batch applied for
    private ObjectId batchId;

    // Academic Student record, set only after approval
    private ObjectId studentId;

    private String fullName;
    private String email;
    private String mobile;
    private LocalDate dateOfBirth;
    private String address;
    private String qualification;

    private AdmissionStatus status;

    private Instant submittedAt;

    // Filled when the admin approves or rejects
    private Instant reviewedAt;
    private String reviewedBy;
    private String remarks;
}
