
package com.marvellous.MarvellousFullstackPortal.controller;

import com.marvellous.MarvellousFullstackPortal.Entity.Payment;
import com.marvellous.MarvellousFullstackPortal.service.PaymentService;

import org.bson.types.ObjectId;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/payment")
public class PaymentController
{
    private final PaymentService paymentService;

    @Autowired
    public PaymentController(PaymentService paymentService)
    {
        this.paymentService = paymentService;
    }

    //record payment
    @PostMapping
    public ResponseEntity<Payment> addPayment(@RequestBody Payment payment)
    {
        Payment savedPayment = paymentService.addPayment(payment);
        return new ResponseEntity<>(savedPayment, HttpStatus.CREATED);
    }

    // Delete a wrongly recorded payment
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deletePayment(@PathVariable String id)
    {
        if(!ObjectId.isValid(id))
        {
            return new ResponseEntity<>(HttpStatus.BAD_REQUEST);
        }

        paymentService.deletePayment(new ObjectId(id));

        return new ResponseEntity<>(HttpStatus.NO_CONTENT);
    }

    // Get all payment records
    @GetMapping
    public ResponseEntity<List<Payment>> getAllPayments()
    {
        return new ResponseEntity<>(
                paymentService.getAllPayments(),
                HttpStatus.OK
        );
    }

    //get all payments made bt student
    @GetMapping("/student/{studentId}")
    public ResponseEntity<List<Payment>> getPaymentByStudent(
            @PathVariable String studentId)
    {
        if(!ObjectId.isValid(studentId))
        {
            return new ResponseEntity<>(HttpStatus.BAD_REQUEST);
        }

        return new ResponseEntity<>(
                paymentService.getPaymentsByStudent(
                        new ObjectId(studentId)),
                HttpStatus.OK);
    }

    //Get total fees paid by student
    @GetMapping("/student/{studentId}/batch/{batchId}/paid")
    public ResponseEntity<Integer> getTotalPaid(
            @PathVariable String studentId,
            @PathVariable String batchId)
    {
        if(!ObjectId.isValid(studentId) || !ObjectId.isValid(batchId))
        {
            return new ResponseEntity<>(HttpStatus.BAD_REQUEST);
        }

        return new ResponseEntity<>(
                paymentService.getTotalPaid(
                        new ObjectId(studentId),
                        new ObjectId(batchId)),
                HttpStatus.OK);
    }

    // Get remaining fees
    @GetMapping("/student/{studentId}/batch/{batchId}/remaining")
    public ResponseEntity<Integer> getRemainingFees(
            @PathVariable String studentId,
            @PathVariable String batchId)
    {
        if(!ObjectId.isValid(studentId) || !ObjectId.isValid(batchId))
        {
            return new ResponseEntity<>(HttpStatus.BAD_REQUEST);
        }

        return new ResponseEntity<>(
                paymentService.getRemainingFees(
                        new ObjectId(studentId),
                        new ObjectId(batchId)),
                HttpStatus.OK);
    }

    // Get all payments for a particular batch
    @GetMapping("/batch/{batchId}")
    public ResponseEntity<List<Payment>> getPaymentsByBatch(
            @PathVariable String batchId)
    {
        if(!ObjectId.isValid(batchId))
        {
            return new ResponseEntity<>(HttpStatus.BAD_REQUEST);
        }

        return new ResponseEntity<>(
                paymentService.getPaymentsByBatch(
                        new ObjectId(batchId)),
                HttpStatus.OK);
    }
}
