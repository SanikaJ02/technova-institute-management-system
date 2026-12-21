package com.marvellous.MarvellousFullstackPortal.Repository;

import com.marvellous.MarvellousFullstackPortal.Entity.AdmissionApplication;
import com.marvellous.MarvellousFullstackPortal.Entity.AdmissionStatus;
import org.bson.types.ObjectId;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.Collection;
import java.util.List;

public interface AdmissionRepository extends MongoRepository<AdmissionApplication, ObjectId>
{
    List<AdmissionApplication> findByUserId(ObjectId userId);

    List<AdmissionApplication> findByStudentId(ObjectId studentId);

    boolean existsByUserIdAndBatchIdAndStatusIn(
            ObjectId userId, ObjectId batchId, Collection<AdmissionStatus> statuses);

    boolean existsByUserIdAndStatus(ObjectId userId, AdmissionStatus status);

    boolean existsByBatchId(ObjectId batchId);
}
