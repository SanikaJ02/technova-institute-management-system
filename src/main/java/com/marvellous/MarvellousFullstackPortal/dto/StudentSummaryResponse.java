package com.marvellous.MarvellousFullstackPortal.dto;

import lombok.Getter;
import lombok.Setter;
import org.bson.types.ObjectId;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

// Everything the student dashboard needs about the student's own enrolment.
// Read-only. enrolled == false for accounts that have no approved admission.
@Getter
@Setter
public class StudentSummaryResponse
{
    private boolean enrolled;

    private ObjectId batchId;
    private String batchName;
    private String facultyName;
    private String schedule;
    private LocalDate startDate;
    private String duration;
    private String syllabus;

    private int totalFees;
    private int feesPaid;
    private int feesRemaining;
    private List<PaymentLine> payments = new ArrayList<>();

    private int sessionsTotal;
    private int sessionsPresent;
    private int sessionsAbsent;
    // -1 when no attendance has been recorded yet
    private int attendancePercent = -1;

    @Getter
    @Setter
    public static class PaymentLine
    {
        private LocalDate paymentDate;
        private int amount;
        private String paymentMode;
    }
}
