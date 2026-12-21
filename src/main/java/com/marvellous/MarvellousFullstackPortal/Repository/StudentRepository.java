package com.marvellous.MarvellousFullstackPortal.Repository;

import com.marvellous.MarvellousFullstackPortal.Entity.Student;
import org.bson.types.ObjectId;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.List;
import java.util.Optional;

public interface StudentRepository extends MongoRepository<Student, ObjectId> {
    List<Student> findByBatchId(ObjectId batchId);
    Optional<Student> findByEmail(String email);
    boolean existsByBatchId(ObjectId batchId);

}
