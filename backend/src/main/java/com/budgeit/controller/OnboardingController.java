package com.budgeit.controller;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.budgeit.dto.onboarding.ConcluirOnboardingRequest;
import com.budgeit.dto.onboarding.ConcluirOnboardingResponse;

import jakarta.validation.Valid;

@RestController
@CrossOrigin
@RequestMapping("/api/onboarding")
public class OnboardingController {

    @PutMapping
    public ResponseEntity<ConcluirOnboardingResponse> concluirOnboarding(
            @Valid @RequestBody ConcluirOnboardingRequest request) {
        return ResponseEntity.status(HttpStatus.NOT_IMPLEMENTED).build();
    }
}
