
package com.marvellous.MarvellousFullstackPortal.controller;

import com.marvellous.MarvellousFullstackPortal.Entity.Attendance;
import com.marvellous.MarvellousFullstackPortal.service.AttendanceService;

import org.bson.types.ObjectId;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.time.format.DateTimeParseException;
import java.util.List;

@RestController
@RequestMapping("/attendance")
public class AttendanceController
{
    private final AttendanceService attendanceService;

    @Autowired
    public AttendanceController(AttendanceService attendanceService)
    {
        this.attendanceService = attendanceService;
    }

    //Mark attendance
    @PostMapping
    public ResponseEntity<Attendance> markAttendance(
            @RequestBody Attendance attendance)
    {
        Attendance savedAttendance =
                attendanceService.markAttendance(attendance);

        return new ResponseEntity<>(
                savedAttendance, HttpStatus.CREATED);
    }

    // ADMIN: correct a saved attendance session (only the marks change)
    @PutMapping("/{id}")
    public ResponseEntity<Attendance> updateAttendance(
            @PathVariable String id,
            @RequestBody Attendance attendance)
    {
        if(!ObjectId.isValid(id))
        {
            return new ResponseEntity<>(HttpStatus.BAD_REQUEST);
        }

        Attendance updated = attendanceService.updateAttendance(
                new ObjectId(id),
                attendance == null ? null : attendance.getRecords());

        return new ResponseEntity<>(updated, HttpStatus.OK);
    }

    // get all attendance record of a batch
    @GetMapping("/batch/{batchId}")
    public ResponseEntity<List<Attendance>> getAttendanceByBatch(
            @PathVariable String batchId)
    {
        if(!ObjectId.isValid(batchId))
        {
            return new ResponseEntity<>(HttpStatus.BAD_REQUEST);
        }

        List<Attendance> records =
                attendanceService.getAttendanceByBatch(
                        new ObjectId(batchId));

        return new ResponseEntity<>(records, HttpStatus.OK);
    }

    // get attendance of a batch on a particular date
    @GetMapping("/batch/{batchId}/date/{date}")
    public ResponseEntity<Attendance> getAttendanceByBatchAndDate(
            @PathVariable String batchId,
            @PathVariable String date)
    {
        if(!ObjectId.isValid(batchId))
        {
            return new ResponseEntity<>(HttpStatus.BAD_REQUEST);
        }

        LocalDate attendanceDate;

        try
        {
            attendanceDate = LocalDate.parse(date);
        }
        catch(DateTimeParseException e)
        {
            return new ResponseEntity<>(HttpStatus.BAD_REQUEST);
        }

        Attendance attendance =
                attendanceService.getAttendanceByBatchAndDate(
                        new ObjectId(batchId), attendanceDate);

        return new ResponseEntity<>(attendance, HttpStatus.OK);
    }
}
