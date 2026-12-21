
package com.marvellous.MarvellousFullstackPortal.service;

import com.marvellous.MarvellousFullstackPortal.Entity.BatchEntry;
import com.marvellous.MarvellousFullstackPortal.Entity.Payment;
import com.marvellous.MarvellousFullstackPortal.Entity.Student;
import com.marvellous.MarvellousFullstackPortal.Repository.BatchEntryRepository;
import com.marvellous.MarvellousFullstackPortal.Repository.PaymentRepository;
import com.marvellous.MarvellousFullstackPortal.Repository.StudentRepository;
import org.bson.types.ObjectId;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Optional;

@Service
public class PaymentService
{
    private final PaymentRepository paymentRepository;
    private final StudentRepository studentRepository;
    private final BatchEntryRepository batchEntryRepository;

    @Autowired
    public PaymentService(PaymentRepository paymentRepository, StudentRepository studentRepository, BatchEntryRepository batchEntryRepository)
    {
        this.paymentRepository = paymentRepository;
        this.studentRepository = studentRepository;
        this.batchEntryRepository = batchEntryRepository;
    }

    // Record new payment
    public Payment addPayment(Payment payment)
    {
        if(payment == null)
            throw new IllegalArgumentException("Payment details are required");

        if(payment.getStudentId() == null)
            throw new IllegalArgumentException("Student ID is required");

        if(payment.getBatchId() == null)
            throw new IllegalArgumentException("Batch ID is required");

        // 1. Validate payment amount
        if(payment.getAmount() <= 0)
        {
            throw new IllegalArgumentException("Payment must be greater than zero");
        }

        // 2. Check whether student exists
        Optional<Student> student = studentRepository.findById(payment.getStudentId());

        if(student.isEmpty())
        {
            throw new IllegalArgumentException("Student not found");
        }

        // 3. Check whether batch exists
        Optional<BatchEntry> batch = batchEntryRepository.findById(payment.getBatchId());

        if(batch.isEmpty())
        {
            throw new IllegalArgumentException("Batch not found");
        }

        // 4. Check whether student belongs to this batch
        if(!payment.getBatchId().equals(student.get().getBatchId()))
        {
            throw new IllegalArgumentException("Student does not belong to this batch");
        }

        // 5. Validate payment and mode
        if(payment.getPaymentDate() == null)
        {
            throw new IllegalArgumentException("Payment date is required");
        }

        if(payment.getPaymentMode() == null)
        {
            throw new IllegalArgumentException("Payment mode is required");
        }

        payment.setPaymentMode(payment.getPaymentMode().trim().toUpperCase());

        if(!List.of("CASH", "UPI", "BANK_TRANSFER").contains(payment.getPaymentMode()))
        {
            throw new IllegalArgumentException("Invalid payment mode");
        }

        if(!payment.getPaymentMode().equals("CASH") &&
                (payment.getTransactionId() == null ||
                        payment.getTransactionId().isBlank()))
        {
            throw new IllegalArgumentException("Transaction ID is required for digital payments");
        }

        // 6. Calculate previously paid amount
        List<Payment> previousPayments =
                paymentRepository.findByStudentIdAndBatchId(payment.getStudentId(), payment.getBatchId());

        int totalPaid = previousPayments.stream()
                .mapToInt(Payment::getAmount)
                .sum();

        // 7. Check remaining fees
        int totalFees = batch.get().getFees();
        int remainingFees = totalFees - totalPaid;

        if(payment.getAmount() > remainingFees)
        {
            throw new IllegalArgumentException("Payment exceeds remaining fees");
        }

        // 8. Save payment
        return paymentRepository.save(payment);
    }


    // ADMIN: remove a wrongly recorded payment (the fee summary recalculates)
    public void deletePayment(ObjectId id)
    {
        if(id == null)
            throw new IllegalArgumentException("Payment ID is required");

        if(!paymentRepository.existsById(id))
            throw new IllegalArgumentException("Payment not found");

        paymentRepository.deleteById(id);
    }

    // Get all payments made by a student
    public List<Payment> getPaymentsByStudent(ObjectId studentId)
    {
        return paymentRepository.findByStudentId(studentId);
    }

    // Get total fees paid by a student for a batch
    public int getTotalPaid(ObjectId studentId, ObjectId batchId)
    {
        List<Payment> payments =
                paymentRepository.findByStudentIdAndBatchId(
                        studentId, batchId);

        return payments.stream()
                .mapToInt(Payment::getAmount)
                .sum();
    }

    // Get remaining fees

    public int getRemainingFees(ObjectId studentId, ObjectId batchId)
    {
        // Check whether student exists
        Optional<Student> student =
                studentRepository.findById(studentId);

        if(student.isEmpty())
        {
            throw new IllegalArgumentException("Student not found");
        }

        // Check whether batch exists
        Optional<BatchEntry> batch =
                batchEntryRepository.findById(batchId);

        if(batch.isEmpty())
        {
            throw new IllegalArgumentException("Batch not found");
        }

        // Check whether student belongs to this batch
        if(!batchId.equals(student.get().getBatchId()))
        {
            throw new IllegalArgumentException(
                    "Student does not belong to this batch");
        }

        // Calculate remaining fees
        int totalFees = batch.get().getFees();
        int totalPaid = getTotalPaid(studentId, batchId);

        return totalFees - totalPaid;
    }


    // Get all payments made by students in a particular batch
    public List<Payment> getPaymentsByBatch(ObjectId batchId)
    {
        return paymentRepository.findByBatchId(batchId);
    }

    // Get all payment records
    public List<Payment> getAllPayments()
    {
        return paymentRepository.findAll();
    }

}
