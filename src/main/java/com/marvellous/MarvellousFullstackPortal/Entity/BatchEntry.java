package com.marvellous.MarvellousFullstackPortal.Entity;

import lombok.Getter;
import lombok.Setter;
import org.bson.types.ObjectId;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.LocalDate;

@Document(collection = "BatchDetails")
@Getter
@Setter
public class BatchEntry
{
    @Id
    private ObjectId id;

    private String name;
    private int fees;
    private ObjectId facultyId;

    // Whether students can apply for admission to this batch.
    // Existing batches without this field are treated as closed.
    private boolean admissionOpen;

    // Optional details shown to students (all can be empty on old batches)
    // e.g. "Mon-Fri, 10:00-12:00"
    private String schedule;
    private LocalDate startDate;
    // e.g. "3 months"
    private String duration;
    // Plain text, one topic per line
    private String syllabus;
}
