package com.marvellous.MarvellousFullstackPortal.dto;

import lombok.Getter;
import lombok.Setter;
import org.bson.types.ObjectId;

import java.time.LocalDate;

// A batch taught by the logged-in faculty member
@Getter
@Setter
public class FacultyBatchResponse
{
    private ObjectId id;
    private String name;
    private int fees;
    private int studentCount;
    private String schedule;
    private LocalDate startDate;
    private String duration;
    private String syllabus;
}
