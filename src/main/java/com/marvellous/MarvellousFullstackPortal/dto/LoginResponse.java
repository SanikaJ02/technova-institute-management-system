package com.marvellous.MarvellousFullstackPortal.dto;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class LoginResponse
{
    private String token;
    private String email;
    private String role;
    private String name;

    public LoginResponse(String token, String email, String role)
    {
        this.token = token;
        this.email = email;
        this.role = role;
    }

    public LoginResponse(String token, String email, String role, String name)
    {
        this(token, email, role);
        this.name = name;
    }

}
