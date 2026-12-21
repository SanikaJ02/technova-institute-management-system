package com.marvellous.MarvellousFullstackPortal.dto;

import lombok.Getter;
import lombok.Setter;
import org.bson.types.ObjectId;

import java.time.LocalDate;

// Request body for submitting an admission application.
// Email is intentionally NOT accepted - it always comes from the logged-in account.
@Getter
@Setter
public class AdmissionRequest
{
    private ObjectId batchId;
    private String fullName;
    private String mobile;
    private LocalDate dateOfBirth;
    private String address;
    private String qualification;
}
