package com.budgeit.controller;

import org.springframework.http.ResponseEntity;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.budgeit.dto.dashboard.DashboardResumoResponse;
import com.budgeit.service.DashboardService;

import jakarta.validation.constraints.Pattern;

@RestController
@Validated
@RequestMapping("/api/dashboard")
public class DashboardController {

    private final DashboardService dashboardService;

    public DashboardController(DashboardService dashboardService) {
        this.dashboardService = dashboardService;
    }

    @GetMapping("/resumo")
    public ResponseEntity<DashboardResumoResponse> obterResumo(
            @RequestParam(required = false)
            @Pattern(regexp = "^\\d{4}-(0[1-9]|1[0-2])$", message = "mesReferencia deve estar no formato YYYY-MM")
            String mesReferencia) {
        return ResponseEntity.ok(dashboardService.obterResumo(mesReferencia));
    }
}