package com.marvellous.MarvellousFullstackPortal.dto;

import lombok.Getter;
import lombok.Setter;

// Temporary password chosen by the admin when creating a faculty login
@Getter
@Setter
public class FacultyLoginRequest
{
    private String password;
}
