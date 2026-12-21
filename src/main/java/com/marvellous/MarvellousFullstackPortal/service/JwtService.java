
package com.marvellous.MarvellousFullstackPortal.service;

import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.util.Date;

@Service
public class JwtService
{
    // Secret key used to sign JWT tokens
    @Value("${app.jwt.secret}")
    private String SECRET_KEY;

    private SecretKey getSigningKey()
    {
        if(SECRET_KEY == null || SECRET_KEY.isBlank())
        {
            throw new IllegalStateException("JWT secret key is missing");
        }

        return Keys.hmacShaKeyFor(
                SECRET_KEY.getBytes(StandardCharsets.UTF_8)
        );
    }

    // Generate JWT token
    public String generateToken(String email, String role)
    {
        if(email == null || email.isBlank() ||
                role == null || role.isBlank())
        {
            throw new IllegalArgumentException(
                    "Email and role are required to generate token");
        }

        SecretKey key = getSigningKey();

        return Jwts.builder()
                .subject(email)
                .claim("role", role)
                .issuedAt(new Date())
                .expiration(
                        new Date(System.currentTimeMillis() + 86400000)
                )
                .signWith(key)
                .compact();
    }

    public String extractEmail(String token)
    {
        if(token == null || token.isBlank())
        {
            throw new IllegalArgumentException("JWT token is required");
        }

        SecretKey key = getSigningKey();

        return Jwts.parser()
                .verifyWith(key)
                .build()
                .parseSignedClaims(token)
                .getPayload()
                .getSubject();
    }

    public boolean isTokenValid(String token, String email)
    {
        try
        {
            if(email == null || email.isBlank())
            {
                return false;
            }

            String tokenEmail = extractEmail(token);

            return tokenEmail != null && tokenEmail.equals(email);
        }
        catch(Exception e)
        {
            return false;
        }
    }
}
