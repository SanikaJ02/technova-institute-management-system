package com.marvellous.MarvellousFullstackPortal.Entity;


import lombok.Getter;
import lombok.Setter;
import org.bson.types.ObjectId;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;

@Document(collection = "Faculty")
@Getter
@Setter
public class Faculty
{
    @Id
    private ObjectId id;

    private String name;
    private String email;
    private String phone;
    private String qualification;
    private String specialization;
    private int experience;
}
