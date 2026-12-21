package com.marvellous.MarvellousFullstackPortal.dto;

import lombok.Getter;
import lombok.Setter;

// Optional remarks entered by the admin when approving or rejecting
@Getter
@Setter
public class AdmissionDecisionRequest
{
    private String remarks;
}
