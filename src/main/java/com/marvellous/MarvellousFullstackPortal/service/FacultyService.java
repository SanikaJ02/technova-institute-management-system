
package com.marvellous.MarvellousFullstackPortal.service;

import com.marvellous.MarvellousFullstackPortal.Entity.Faculty;
import com.marvellous.MarvellousFullstackPortal.Entity.User;
import com.marvellous.MarvellousFullstackPortal.Entity.Role;
import com.marvellous.MarvellousFullstackPortal.Repository.FacultyRepository;
import com.marvellous.MarvellousFullstackPortal.Repository.BatchEntryRepository;
import com.marvellous.MarvellousFullstackPortal.Repository.UserRepository;

import org.bson.types.ObjectId;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.regex.Pattern;

@Service
public class FacultyService
{
    private final FacultyRepository facultyRepository;
    private final BatchEntryRepository batchEntryRepository;
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    private static final Pattern EMAIL_PATTERN =
            Pattern.compile("^[^\\s@]+@[^\\s@]+\\.[^\\s@]{2,}$");

    @Autowired
    public FacultyService(FacultyRepository facultyRepository,
                          BatchEntryRepository batchEntryRepository,
                          UserRepository userRepository,
                          PasswordEncoder passwordEncoder)
    {
        this.facultyRepository = facultyRepository;
        this.batchEntryRepository = batchEntryRepository;
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
    }

    // ---------------------------------------------------------------
    // Faculty login (created by the ADMIN, never self-registered)
    // ---------------------------------------------------------------

    // ids (as strings) of the faculty members that already have a login
    public List<String> getFacultyIdsWithLogin()
    {
        List<String> ids = new ArrayList<>();

        for(User user : userRepository.findAll())
        {
            if(user.getRole() == Role.FACULTY && user.getReferenceId() != null)
                ids.add(user.getReferenceId().toString());
        }

        return ids;
    }

    // Create a FACULTY login linked to a faculty record.
    // The login email is the faculty record's email.
    public void createLogin(String id, String temporaryPassword)
    {
        Faculty faculty = getFacultyById(id);

        validatePassword(temporaryPassword);

        if(userRepository.findByReferenceIdAndRole(
                faculty.getId(), Role.FACULTY).isPresent())
            throw new IllegalArgumentException(
                    "This faculty member already has a login");

        String email = faculty.getEmail().trim().toLowerCase();

        if(!EMAIL_PATTERN.matcher(email).matches())
            throw new IllegalArgumentException(
                    "Faculty email is not valid. Edit the faculty first");

        if(userRepository.existsByEmail(email))
            throw new IllegalArgumentException(
                    "An account with this email already exists");

        User user = new User();

        user.setName(faculty.getName().trim());
        user.setEmail(email);
        user.setPassword(passwordEncoder.encode(temporaryPassword));
        user.setRole(Role.FACULTY);
        user.setReferenceId(faculty.getId());

        userRepository.save(user);
    }

    // Admin sets a new temporary password for an existing faculty login
    public void resetLoginPassword(String id, String temporaryPassword)
    {
        Faculty faculty = getFacultyById(id);

        validatePassword(temporaryPassword);

        User user = userRepository
                .findByReferenceIdAndRole(faculty.getId(), Role.FACULTY)
                .orElseThrow(() -> new IllegalArgumentException(
                        "This faculty member has no login yet"));

        user.setPassword(passwordEncoder.encode(temporaryPassword));

        userRepository.save(user);
    }

    private void validatePassword(String password)
    {
        if(password == null || password.length() < 8)
            throw new IllegalArgumentException(
                    "Password must contain at least 8 characters");

        if(password.getBytes(StandardCharsets.UTF_8).length > 72)
            throw new IllegalArgumentException(
                    "Password must not exceed 72 bytes");
    }

    // C-> Create -> POST
    public Faculty addFaculty(Faculty faculty)
    {
        validateFaculty(faculty);

        return facultyRepository.save(faculty);
    }

    // R -> Read -> GET
    public List<Faculty> getAllFaculty()
    {
        return facultyRepository.findAll();
    }

    // Get Faculty By ID
    public Faculty getFacultyById(String id)
    {
        if(id == null || !ObjectId.isValid(id))
            throw new IllegalArgumentException("Invalid Faculty ID");

        return facultyRepository.findById(new ObjectId(id))
                .orElseThrow(() ->
                        new IllegalArgumentException("Faculty not found"));
    }

    // Update Faculty
    public Faculty updateFaculty(String id, Faculty faculty)
    {
        validateFaculty(faculty);

        Faculty existingFaculty = getFacultyById(id);

        existingFaculty.setName(faculty.getName());
        existingFaculty.setEmail(faculty.getEmail());
        existingFaculty.setPhone(faculty.getPhone());
        existingFaculty.setQualification(faculty.getQualification());
        existingFaculty.setSpecialization(faculty.getSpecialization());
        existingFaculty.setExperience(faculty.getExperience());

        Optional<User> facultyUser =
                userRepository.findByReferenceIdAndRole(
                        existingFaculty.getId(), Role.FACULTY);

        if(facultyUser.isPresent())
        {
            String newEmail = faculty.getEmail().trim().toLowerCase();
            User user = facultyUser.get();

            if(!newEmail.equals(user.getEmail()))
            {
                if(!EMAIL_PATTERN.matcher(newEmail).matches())
                    throw new IllegalArgumentException(
                            "Enter a valid email address");

                if(userRepository.existsByEmail(newEmail))
                    throw new IllegalArgumentException(
                            "An account with this email already exists");

                user.setEmail(newEmail);
            }

            user.setName(faculty.getName().trim());
            userRepository.save(user);
        }

        return facultyRepository.save(existingFaculty);
    }

    // Delete Faculty
    public void deleteFaculty(String id)
    {
        if(id == null || !ObjectId.isValid(id))
            throw new IllegalArgumentException("Invalid Faculty ID");

        ObjectId facultyId = new ObjectId(id);

        if(!facultyRepository.existsById(facultyId))
            throw new IllegalArgumentException("Faculty not found");

        if(batchEntryRepository.existsByFacultyId(facultyId))
            throw new IllegalArgumentException(
                    "Cannot delete faculty assigned to a batch");

        Optional<User> facultyUser =
                userRepository.findByReferenceIdAndRole(
                        facultyId, Role.FACULTY);

        facultyUser.ifPresent(user ->
                userRepository.deleteById(user.getId()));

        facultyRepository.deleteById(facultyId);
    }

    // Validate Faculty Details
    private void validateFaculty(Faculty faculty)
    {
        if(faculty == null)
            throw new IllegalArgumentException("Faculty details are required");

        if(faculty.getName() == null || faculty.getName().isBlank())
            throw new IllegalArgumentException("Faculty name is required");

        if(faculty.getEmail() == null || faculty.getEmail().isBlank())
            throw new IllegalArgumentException("Faculty email is required");

        if(faculty.getPhone() == null || faculty.getPhone().isBlank())
            throw new IllegalArgumentException("Faculty phone is required");

        if(faculty.getQualification() == null ||
                faculty.getQualification().isBlank())
            throw new IllegalArgumentException("Faculty qualification is required");

        if(faculty.getSpecialization() == null ||
                faculty.getSpecialization().isBlank())
            throw new IllegalArgumentException("Faculty specialization is required");

        if(faculty.getExperience() < 0)
            throw new IllegalArgumentException("Experience cannot be negative");
    }
}
