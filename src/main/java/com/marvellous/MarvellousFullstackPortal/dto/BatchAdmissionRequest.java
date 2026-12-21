package com.marvellous.MarvellousFullstackPortal.dto;

import lombok.Getter;
import lombok.Setter;

// Opens or closes admissions for a batch
@Getter
@Setter
public class BatchAdmissionRequest
{
    private Boolean open;
}
