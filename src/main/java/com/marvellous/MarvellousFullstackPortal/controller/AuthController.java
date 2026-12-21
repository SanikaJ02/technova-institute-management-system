
package com.marvellous.MarvellousFullstackPortal.controller;

import com.marvellous.MarvellousFullstackPortal.Entity.User;
import com.marvellous.MarvellousFullstackPortal.dto.LoginRequest;
import com.marvellous.MarvellousFullstackPortal.dto.LoginResponse;
import com.marvellous.MarvellousFullstackPortal.dto.RegistrationResponse;
import com.marvellous.MarvellousFullstackPortal.service.UserService;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/auth")
public class AuthController
{
    private final UserService userService;

    @Autowired
    public AuthController(UserService userService)
    {
        this.userService = userService;
    }

    // Register Student
    @PostMapping("/register")
    public ResponseEntity<RegistrationResponse> registerUser(
            @RequestBody User user)
    {
        RegistrationResponse response = userService.registerUser(user);

        return new ResponseEntity<>(response, HttpStatus.CREATED);
    }

    // Login User
    @PostMapping("/login")
    public ResponseEntity<LoginResponse> loginUser(
            @RequestBody LoginRequest request)
    {
        LoginResponse response = userService.loginUser(request);

        return new ResponseEntity<>(response, HttpStatus.OK);
    }
}
