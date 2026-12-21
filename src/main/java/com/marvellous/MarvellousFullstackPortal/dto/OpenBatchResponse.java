package com.marvellous.MarvellousFullstackPortal.dto;

import lombok.Getter;
import lombok.Setter;
import org.bson.types.ObjectId;

import java.time.LocalDate;

// Student view of a batch. Only the faculty NAME is exposed (no email / phone).
// "admissionOpen" false means the batch is full / closed for new applications.
@Getter
@Setter
public class OpenBatchResponse
{
    private ObjectId id;
    private String name;
    private int fees;
    private String facultyName;

    private boolean admissionOpen;

    private String schedule;
    private LocalDate startDate;
    private String duration;
    private String syllabus;
}
