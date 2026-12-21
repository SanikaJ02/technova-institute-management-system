package com.marvellous.MarvellousFullstackPortal.Entity;

import lombok.Getter;
import lombok.Setter;

import org.bson.types.ObjectId;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

@Document(collection = "UserDetails")
@Getter
@Setter
public class User
{
    @Id
    private ObjectId id;

    private String name;

    // Unique at database level (the service also checks, but two quick
    // requests could both pass that check)
    @Indexed(unique = true)
    private String email;

    private String password;

    private Role role;

    private ObjectId referenceId;
}


