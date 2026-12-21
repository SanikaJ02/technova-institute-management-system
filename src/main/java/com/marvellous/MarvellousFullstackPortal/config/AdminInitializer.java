
package com.marvellous.MarvellousFullstackPortal.config;

import com.marvellous.MarvellousFullstackPortal.Entity.Role;
import com.marvellous.MarvellousFullstackPortal.Entity.User;
import com.marvellous.MarvellousFullstackPortal.Repository.UserRepository;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.crypto.password.PasswordEncoder;

@Configuration
public class AdminInitializer
{
    @Value("${app.admin.name}")
    private String adminName;

    @Value("${app.admin.email}")
    private String adminEmail;

    @Value("${app.admin.password}")
    private String adminPassword;

    @Bean
    public CommandLineRunner createAdmin(
            UserRepository userRepository,
            PasswordEncoder passwordEncoder)
    {
        return args ->
        {
            if(adminName == null || adminName.isBlank() ||
                    adminEmail == null || adminEmail.isBlank() ||
                    adminPassword == null || adminPassword.isBlank())
            {
                throw new IllegalStateException(
                        "Admin environment variables are missing");
            }

            String email = adminEmail.trim().toLowerCase();

            if(userRepository.findByEmail(email).isPresent())
            {
                System.out.println("Admin account already exists.");
                return;
            }

            User admin = new User();

            admin.setName(adminName.trim());
            admin.setEmail(email);
            admin.setPassword(passwordEncoder.encode(adminPassword));
            admin.setRole(Role.ADMIN);

            userRepository.save(admin);

            System.out.println("Initial Admin account created successfully.");
        };
    }
}
