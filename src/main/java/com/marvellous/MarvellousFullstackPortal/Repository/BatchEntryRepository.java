package com.marvellous.MarvellousFullstackPortal.Repository;

import com.marvellous.MarvellousFullstackPortal.Entity.BatchEntry;
import org.bson.types.ObjectId;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.List;

public interface BatchEntryRepository extends MongoRepository<BatchEntry, ObjectId>
{
    boolean existsByFacultyId(ObjectId facultyId);

    List<BatchEntry> findByFacultyId(ObjectId facultyId);
}
