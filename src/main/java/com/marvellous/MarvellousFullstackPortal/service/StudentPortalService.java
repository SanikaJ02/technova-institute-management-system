package com.marvellous.MarvellousFullstackPortal.service;

import com.marvellous.MarvellousFullstackPortal.Entity.Attendance;
import com.marvellous.MarvellousFullstackPortal.Entity.BatchEntry;
import com.marvellous.MarvellousFullstackPortal.Entity.Faculty;
import com.marvellous.MarvellousFullstackPortal.Entity.Payment;
import com.marvellous.MarvellousFullstackPortal.Entity.Role;
import com.marvellous.MarvellousFullstackPortal.Entity.Student;
import com.marvellous.MarvellousFullstackPortal.Entity.User;
import com.marvellous.MarvellousFullstackPortal.Repository.AttendanceRepository;
import com.marvellous.MarvellousFullstackPortal.Repository.BatchEntryRepository;
import com.marvellous.MarvellousFullstackPortal.Repository.FacultyRepository;
import com.marvellous.MarvellousFullstackPortal.Repository.PaymentRepository;
import com.marvellous.MarvellousFullstackPortal.Repository.StudentRepository;
import com.marvellous.MarvellousFullstackPortal.Repository.UserRepository;
import com.marvellous.MarvellousFullstackPortal.dto.StudentSummaryResponse;
import com.marvellous.MarvellousFullstackPortal.exception.ResourceNotFoundException;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;

// Read-only data for the logged-in STUDENT. The student is found from the
// login, never from the request, so nobody can ask for another student's data.
@Service
public class StudentPortalService
{
    private final UserRepository userRepository;
    private final StudentRepository studentRepository;
    private final BatchEntryRepository batchEntryRepository;
    private final FacultyRepository facultyRepository;
    private final PaymentRepository paymentRepository;
    private final AttendanceRepository attendanceRepository;

    @Autowired
    public StudentPortalService(UserRepository userRepository,
                                StudentRepository studentRepository,
                                BatchEntryRepository batchEntryRepository,
                                FacultyRepository facultyRepository,
                                PaymentRepository paymentRepository,
                                AttendanceRepository attendanceRepository)
    {
        this.userRepository = userRepository;
        this.studentRepository = studentRepository;
        this.batchEntryRepository = batchEntryRepository;
        this.facultyRepository = facultyRepository;
        this.paymentRepository = paymentRepository;
        this.attendanceRepository = attendanceRepository;
    }

    public StudentSummaryResponse getSummary(String accountEmail)
    {
        if(accountEmail == null || accountEmail.isBlank())
            throw new ResourceNotFoundException("Student account not found");

        User user = userRepository
                .findByEmail(accountEmail.trim().toLowerCase())
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Student account not found"));

        if(user.getRole() != Role.STUDENT)
            throw new ResourceNotFoundException("Student account not found");

        StudentSummaryResponse summary = new StudentSummaryResponse();

        // No Student record yet = no approved admission yet
        if(user.getReferenceId() == null)
            return summary;

        Student student = studentRepository.findById(user.getReferenceId())
                .orElse(null);

        if(student == null || student.getBatchId() == null)
            return summary;

        BatchEntry batch = batchEntryRepository.findById(student.getBatchId())
                .orElse(null);

        if(batch == null)
            return summary;

        summary.setEnrolled(true);
        summary.setBatchId(batch.getId());
        summary.setBatchName(batch.getName());
        summary.setSchedule(batch.getSchedule());
        summary.setStartDate(batch.getStartDate());
        summary.setDuration(batch.getDuration());
        summary.setSyllabus(batch.getSyllabus());

        if(batch.getFacultyId() != null)
        {
            Faculty faculty =
                    facultyRepository.findById(batch.getFacultyId()).orElse(null);

            if(faculty != null)
                summary.setFacultyName(faculty.getName());
        }

        // ---- fees (read-only) ----
        List<Payment> payments = new ArrayList<>(
                paymentRepository.findByStudentIdAndBatchId(
                        student.getId(), batch.getId()));

        payments.sort(Comparator.comparing(
                Payment::getPaymentDate,
                Comparator.nullsLast(Comparator.reverseOrder())));

        int paid = 0;

        for(Payment payment : payments)
        {
            paid += payment.getAmount();

            StudentSummaryResponse.PaymentLine line =
                    new StudentSummaryResponse.PaymentLine();

            line.setPaymentDate(payment.getPaymentDate());
            line.setAmount(payment.getAmount());
            line.setPaymentMode(payment.getPaymentMode());

            summary.getPayments().add(line);
        }

        summary.setTotalFees(batch.getFees());
        summary.setFeesPaid(paid);
        summary.setFeesRemaining(Math.max(batch.getFees() - paid, 0));

        // ---- attendance (only sessions in which this student was marked) ----
        int total = 0;
        int present = 0;

        for(Attendance session : attendanceRepository.findByBatchId(batch.getId()))
        {
            if(session.getRecords() == null)
                continue;

            for(Attendance.StudentAttendance record : session.getRecords())
            {
                if(record != null && student.getId().equals(record.getStudentId()))
                {
                    total++;

                    if("PRESENT".equals(record.getStatus()))
                        present++;
                }
            }
        }

        summary.setSessionsTotal(total);
        summary.setSessionsPresent(present);
        summary.setSessionsAbsent(total - present);

        if(total > 0)
            summary.setAttendancePercent(
                    (int) Math.round(present * 100.0 / total));

        return summary;
    }
}
