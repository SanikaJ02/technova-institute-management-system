
package com.marvellous.MarvellousFullstackPortal.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import org.springframework.http.HttpMethod;

import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;

import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;

import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;

import java.util.List;

@Configuration
public class SecurityConfig
{
    @Bean
    public PasswordEncoder passwordEncoder()
    {
        return new BCryptPasswordEncoder();
    }

    // CORS configuration for React frontend
    @Bean
    public CorsConfigurationSource corsConfigurationSource()
    {
        CorsConfiguration configuration = new CorsConfiguration();

        configuration.setAllowedOrigins(
                List.of("http://localhost:5173")
        );

        configuration.setAllowedMethods(
                List.of("GET", "POST", "PUT", "DELETE", "OPTIONS")
        );

        configuration.setAllowedHeaders(
                List.of("Authorization", "Content-Type", "Accept")
        );

        configuration.setAllowCredentials(true);

        UrlBasedCorsConfigurationSource source =
                new UrlBasedCorsConfigurationSource();

        source.registerCorsConfiguration("/**", configuration);

        return source;
    }

    @Bean
    public SecurityFilterChain securityFilterChain(
            HttpSecurity http,
            JwtAuthenticationFilter jwtAuthenticationFilter)
            throws Exception
    {
        http
                .cors(cors -> cors.configurationSource(corsConfigurationSource()))

                .csrf(AbstractHttpConfigurer::disable)

                .authorizeHttpRequests(auth -> auth

                        // Login and registration are public
                        .requestMatchers("/auth/**").permitAll()

                        // Allow CORS preflight requests
                        .requestMatchers(HttpMethod.OPTIONS, "/**").permitAll()

                        // Only ADMIN can manage batches
                        .requestMatchers("/batches/**").hasRole("ADMIN")

                        // Only ADMIN can manage students
                        .requestMatchers("/student/**").hasRole("ADMIN")

                        // Only ADMIN can manage faculty
                        .requestMatchers("/faculty/**").hasRole("ADMIN")

                        // Attendance (all batches) is an ADMIN screen. Faculty
                        // use /faculty-portal/**, which only ever touches the
                        // logged-in faculty member's own batches.
                        .requestMatchers("/attendance/**").hasRole("ADMIN")

                        // FACULTY: own profile, batches, students and attendance
                        .requestMatchers("/faculty-portal/**").hasRole("FACULTY")

                        // STUDENT: own enrolment, fees and attendance (read-only)
                        .requestMatchers("/student-portal/**").hasRole("STUDENT")

                        // Only ADMIN can manage payments
                        .requestMatchers("/payment/**").hasRole("ADMIN")

                        // Admission: students browse open batches and apply
                        .requestMatchers(HttpMethod.GET, "/admissions/batches")
                        .hasRole("STUDENT")
                        .requestMatchers(HttpMethod.GET, "/admissions/my")
                        .hasRole("STUDENT")
                        .requestMatchers(HttpMethod.POST, "/admissions")
                        .hasRole("STUDENT")

                        // Admission: everything else is ADMIN only
                        .requestMatchers("/admissions/**").hasRole("ADMIN")

                        // All remaining endpoints require login
                        .anyRequest().authenticated()
                )

                .exceptionHandling(exception -> exception
                        .authenticationEntryPoint((request, response, authException) ->
                                response.sendError(
                                        jakarta.servlet.http.HttpServletResponse.SC_UNAUTHORIZED,
                                        "Unauthorized"
                                )
                        )
                        .accessDeniedHandler((request, response, accessDeniedException) ->
                                response.sendError(
                                        jakarta.servlet.http.HttpServletResponse.SC_FORBIDDEN,
                                        "Forbidden"
                                )
                        )
                )

                .sessionManagement(session -> session
                        .sessionCreationPolicy(SessionCreationPolicy.STATELESS)
                )

                .addFilterBefore(
                        jwtAuthenticationFilter,
                        UsernamePasswordAuthenticationFilter.class
                );

        return http.build();
    }
}
