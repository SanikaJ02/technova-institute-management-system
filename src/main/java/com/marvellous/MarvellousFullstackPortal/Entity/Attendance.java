package com.marvellous.MarvellousFullstackPortal.Entity;

import lombok.Getter;
import lombok.Setter;
import org.bson.types.ObjectId;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.CompoundIndex;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.LocalDate;
import java.util.List;

// One attendance session per batch per date, enforced by the database
@CompoundIndex(name = "batch_date_unique", def = "{'batchId': 1, 'date': 1}", unique = true)
@Document(collection = "AttendanceDetails")
@Getter
@Setter
public class Attendance
{
    @Id
    private ObjectId id;

    private ObjectId batchId;
    private ObjectId facultyId;

    private LocalDate date;

    private List<StudentAttendance> records;

    @Getter
    @Setter
    public static class StudentAttendance
    {
        private ObjectId studentId;
        private String status;
    }
}
