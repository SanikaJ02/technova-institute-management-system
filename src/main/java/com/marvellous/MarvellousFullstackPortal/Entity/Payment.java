package com.marvellous.MarvellousFullstackPortal.Entity;


import lombok.Getter;
import lombok.Setter;
import org.bson.types.ObjectId;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.LocalDate;

@Document (collection = "PaymentDetails")
@Getter
@Setter
public class Payment
{
   @Id
   private ObjectId id;

   private ObjectId studentId;
   private ObjectId batchId;

   private int amount;

   private LocalDate paymentDate;

   private String paymentMode;

   private String transactionId;
}
