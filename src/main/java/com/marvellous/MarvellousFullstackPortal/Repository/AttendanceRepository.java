package com.marvellous.MarvellousFullstackPortal.Repository;

import com.marvellous.MarvellousFullstackPortal.Entity.Attendance;
import org.bson.types.ObjectId;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface AttendanceRepository extends MongoRepository<Attendance, ObjectId>
{
    Optional<Attendance>findByBatchIdAndDate(ObjectId batchId, LocalDate date);
    List<Attendance>findByBatchId(ObjectId batchId);
    boolean existsByBatchId(ObjectId batchId);
    boolean existsByRecordsStudentId(ObjectId studentId);
}
