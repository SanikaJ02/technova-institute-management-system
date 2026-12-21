package com.marvellous.MarvellousFullstackPortal.dto;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class RegistrationResponse
{
    private String id;
    private String name;
    private String email;
    private String role;

    public RegistrationResponse(String id, String name,String email,String role)
    {
        this.id = id;
        this.name = name;
        this.email = email;
        this.role = role;
    }
}
