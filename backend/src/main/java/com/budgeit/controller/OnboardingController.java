package com.budgeit.controller;

import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.budgeit.dto.onboarding.ConcluirOnboardingRequest;
import com.budgeit.dto.onboarding.ConcluirOnboardingResponse;
import com.budgeit.service.OnboardingService;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/onboarding")
public class OnboardingController {

    private final OnboardingService onboardingService;

    public OnboardingController(OnboardingService onboardingService) {
        this.onboardingService = onboardingService;
    }

    @PutMapping
    public ResponseEntity<ConcluirOnboardingResponse> concluirOnboarding(
            Authentication authentication,
            @Valid @RequestBody ConcluirOnboardingRequest request) {
        return ResponseEntity.ok(onboardingService.concluirOnboarding(authentication.getName(), request));
    }
}
