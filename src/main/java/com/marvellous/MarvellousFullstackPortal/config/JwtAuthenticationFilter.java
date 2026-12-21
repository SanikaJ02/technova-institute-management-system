
package com.marvellous.MarvellousFullstackPortal.config;

import com.marvellous.MarvellousFullstackPortal.service.JwtService;
import com.marvellous.MarvellousFullstackPortal.Repository.UserRepository;
import com.marvellous.MarvellousFullstackPortal.Repository.StudentRepository;
import com.marvellous.MarvellousFullstackPortal.Repository.FacultyRepository;
import com.marvellous.MarvellousFullstackPortal.Entity.User;
import com.marvellous.MarvellousFullstackPortal.Entity.Role;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.web.authentication.WebAuthenticationDetailsSource;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.util.List;
import java.util.Optional;

@Component
public class JwtAuthenticationFilter extends OncePerRequestFilter
{
    private final JwtService jwtService;
    private final UserRepository userRepository;
    private final StudentRepository studentRepository;
    private final FacultyRepository facultyRepository;

    @Autowired
    public JwtAuthenticationFilter(JwtService jwtService,
                                   UserRepository userRepository,
                                   StudentRepository studentRepository,
                                   FacultyRepository facultyRepository)
    {
        this.jwtService = jwtService;
        this.userRepository = userRepository;
        this.studentRepository = studentRepository;
        this.facultyRepository = facultyRepository;
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request,
                                    HttpServletResponse response,
                                    FilterChain filterChain)
            throws ServletException, IOException
    {
        String authHeader = request.getHeader("Authorization");

        if(authHeader == null || !authHeader.startsWith("Bearer "))
        {
            filterChain.doFilter(request, response);
            return;
        }

        String token = authHeader.substring(7);

        try
        {
            String email = jwtService.extractEmail(token);

            if(SecurityContextHolder.getContext().getAuthentication() == null)
            {
                Optional<User> userOptional =
                        userRepository.findByEmail(email);

                if(userOptional.isPresent() &&
                        userOptional.get().getRole() != null &&
                        jwtService.isTokenValid(token, email))
                {
                    User user = userOptional.get();

                    boolean validReference = true;

                    if(user.getRole() == Role.STUDENT)
                    {
                        // New student accounts have no Student record until an
                        // admission is approved. A reference that points to a
                        // deleted Student record is still rejected.
                        validReference = user.getReferenceId() == null ||
                                studentRepository.existsById(
                                        user.getReferenceId());
                    }
                    else if(user.getRole() == Role.FACULTY)
                    {
                        validReference = user.getReferenceId() != null &&
                                facultyRepository.existsById(
                                        user.getReferenceId());
                    }

                    if(validReference)
                    {
                        UserDetails userDetails =
                                new org.springframework.security.core.userdetails.User(
                                        user.getEmail(),
                                        user.getPassword(),
                                        List.of(
                                                new SimpleGrantedAuthority(
                                                        "ROLE_" + user.getRole().name()
                                                )
                                        )
                                );

                        UsernamePasswordAuthenticationToken authentication =
                                new UsernamePasswordAuthenticationToken(
                                        userDetails,
                                        null,
                                        userDetails.getAuthorities()
                                );

                        authentication.setDetails(
                                new WebAuthenticationDetailsSource()
                                        .buildDetails(request)
                        );

                        SecurityContextHolder.getContext()
                                .setAuthentication(authentication);
                    }
                }
            }
        }
        catch(Exception e)
        {
            SecurityContextHolder.clearContext();
        }

        filterChain.doFilter(request, response);
    }
}
