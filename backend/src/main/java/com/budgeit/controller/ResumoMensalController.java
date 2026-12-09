package com.budgeit.controller;

import java.util.List;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.budgeit.dto.dashboard.ResumoMensalResponse;
import com.budgeit.service.DashboardService;

@RestController
@RequestMapping("/api/resumos-mensais")
public class ResumoMensalController {

    private final DashboardService dashboardService;

    public ResumoMensalController(DashboardService dashboardService) {
        this.dashboardService = dashboardService;
    }

    @GetMapping
    public ResponseEntity<List<ResumoMensalResponse>> listar() {
        return ResponseEntity.ok(dashboardService.listarResumosMensais());
    }
}
