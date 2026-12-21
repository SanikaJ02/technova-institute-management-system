
package com.marvellous.MarvellousFullstackPortal.controller;

import com.marvellous.MarvellousFullstackPortal.Entity.BatchEntry;
import com.marvellous.MarvellousFullstackPortal.dto.BatchAdmissionRequest;
import com.marvellous.MarvellousFullstackPortal.service.BatchEntryService;

import org.bson.types.ObjectId;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Optional;

@RestController
@RequestMapping("/batches")
public class BatchEntryController
{
    private final BatchEntryService batchEntryService;

    @Autowired
    public BatchEntryController(BatchEntryService batchEntryService)
    {
        this.batchEntryService = batchEntryService;
    }

    // Get All Batches
    @GetMapping
    public ResponseEntity<List<BatchEntry>> getAll()
    {
        List<BatchEntry> alldata = batchEntryService.getAll();

        return new ResponseEntity<>(alldata, HttpStatus.OK);
    }

    // Create Batch
    @PostMapping
    public ResponseEntity<BatchEntry> createEntry(
            @RequestBody BatchEntry myentry)
    {
        batchEntryService.saveEntry(myentry);

        return new ResponseEntity<>(myentry, HttpStatus.CREATED);
    }

    // Get Batch By ID
    @GetMapping("/id/{myid}")
    public ResponseEntity<BatchEntry> getBatchEntryById(
            @PathVariable String myid)
    {
        if(!ObjectId.isValid(myid))
        {
            return new ResponseEntity<>(HttpStatus.BAD_REQUEST);
        }

        Optional<BatchEntry> batchEntry =
                batchEntryService.findById(new ObjectId(myid));

        if(batchEntry.isPresent())
        {
            return new ResponseEntity<>(
                    batchEntry.get(), HttpStatus.OK);
        }

        return new ResponseEntity<>(HttpStatus.NOT_FOUND);
    }

    // Delete Batch
    @DeleteMapping("/id/{myid}")
    public ResponseEntity<Void> deleteEntryById(
            @PathVariable String myid)
    {
        if(!ObjectId.isValid(myid))
        {
            return new ResponseEntity<>(HttpStatus.BAD_REQUEST);
        }

        ObjectId batchId = new ObjectId(myid);

        if(batchEntryService.findById(batchId).isEmpty())
        {
            return new ResponseEntity<>(HttpStatus.NOT_FOUND);
        }

        batchEntryService.deleteById(batchId);

        return new ResponseEntity<>(HttpStatus.NO_CONTENT);
    }

    // Update Batch
    @PutMapping("/id/{myid}")
    public ResponseEntity<BatchEntry> updateEntryById(
            @PathVariable String myid,
            @RequestBody BatchEntry myentry)
    {
        if(!ObjectId.isValid(myid))
        {
            return new ResponseEntity<>(HttpStatus.BAD_REQUEST);
        }

        ObjectId batchId = new ObjectId(myid);

        Optional<BatchEntry> existingBatch =
                batchEntryService.findById(batchId);

        if(existingBatch.isEmpty())
        {
            return new ResponseEntity<>(HttpStatus.NOT_FOUND);
        }

        BatchEntry old = existingBatch.get();

        old.setName(myentry.getName());
        old.setFees(myentry.getFees());
        old.setSchedule(myentry.getSchedule());
        old.setStartDate(myentry.getStartDate());
        old.setDuration(myentry.getDuration());
        old.setSyllabus(myentry.getSyllabus());

        batchEntryService.saveEntry(old);

        return new ResponseEntity<>(old, HttpStatus.OK);
    }

    // Open Or Close Admissions For A Batch
    @PutMapping("/id/{myid}/admission")
    public ResponseEntity<BatchEntry> updateAdmission(
            @PathVariable String myid,
            @RequestBody BatchAdmissionRequest request)
    {
        if(!ObjectId.isValid(myid))
        {
            return new ResponseEntity<>(HttpStatus.BAD_REQUEST);
        }

        BatchEntry updated = batchEntryService.setAdmissionOpen(
                new ObjectId(myid), request.getOpen());

        return new ResponseEntity<>(updated, HttpStatus.OK);
    }

    // Assign Faculty To Batch
    @PutMapping("/assignFaculty/{batchId}/{facultyId}")
    public ResponseEntity<String> assignFaculty(
            @PathVariable String batchId,
            @PathVariable String facultyId)
    {
        if(!ObjectId.isValid(batchId) || !ObjectId.isValid(facultyId))
        {
            return new ResponseEntity<>(
                    "Invalid Batch ID or Faculty ID",
                    HttpStatus.BAD_REQUEST);
        }

        boolean result =
                batchEntryService.assignFaculty(
                        new ObjectId(batchId),
                        new ObjectId(facultyId));

        if(result)
        {
            return new ResponseEntity<>(
                    "Faculty assigned successfully",
                    HttpStatus.OK);
        }

        return new ResponseEntity<>(
                "Invalid Batch ID or Faculty ID",
                HttpStatus.NOT_FOUND);
    }
}
