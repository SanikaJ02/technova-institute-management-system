package com.marvellous.MarvellousFullstackPortal.Entity;


import lombok.Getter;
import lombok.Setter;
import org.bson.types.ObjectId;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

@Document(collection = "Students")
@Getter
@Setter
public class Student
{
    @Id
    private ObjectId id;

    private String name;
    @Indexed(unique = true)
    private String email;
    private String phone;
    private ObjectId batchId;

}
