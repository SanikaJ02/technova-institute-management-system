package com.marvellous.MarvellousFullstackPortal.dto;

import com.marvellous.MarvellousFullstackPortal.Entity.Attendance;
import lombok.Getter;
import lombok.Setter;
import org.bson.types.ObjectId;

import java.time.LocalDate;
import java.util.List;

// Faculty marks attendance. There is NO facultyId here: the server always
// uses the identity of the logged-in faculty member.
@Getter
@Setter
public class FacultyAttendanceRequest
{
    private ObjectId batchId;
    private LocalDate date;
    private List<Attendance.StudentAttendance> records;
}
