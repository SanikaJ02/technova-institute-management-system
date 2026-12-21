
package com.marvellous.MarvellousFullstackPortal.Repository;

import com.marvellous.MarvellousFullstackPortal.Entity.Payment;

import org.bson.types.ObjectId;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.List;

public interface PaymentRepository extends MongoRepository<Payment, ObjectId>
{
    // Get all payments made by a particular student
    List<Payment> findByStudentId(ObjectId studentId);

    // Get all payments for a particular batch
    List<Payment> findByBatchId(ObjectId batchId);

    List<Payment> findByStudentIdAndBatchId(ObjectId studentId, ObjectId batchId);

    boolean existsByBatchId(ObjectId batchId);

    boolean existsByStudentId(ObjectId studentId);
}
