package com.budgeit.controller;

import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.budgeit.dto.perfil.AtualizarPerfilFinanceiroRequest;
import com.budgeit.dto.perfil.PerfilFinanceiroResponse;
import com.budgeit.dto.perfil.PreferenciasNotificacaoRequest;
import com.budgeit.dto.perfil.PreferenciasNotificacaoResponse;
import com.budgeit.service.PerfilFinanceiroService;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/perfil-financeiro")
public class PerfilFinanceiroController {

    private final PerfilFinanceiroService service;

    public PerfilFinanceiroController(PerfilFinanceiroService service) {
        this.service = service;
    }

    @GetMapping
    public ResponseEntity<PerfilFinanceiroResponse> obterPerfilFinanceiro(Authentication authentication) {
        return ResponseEntity.ok(service.obterPerfilAutenticado(authentication.getName()));
    }

    @PutMapping
    public ResponseEntity<PerfilFinanceiroResponse> atualizarPerfilFinanceiro(
            Authentication authentication,
            @Valid @RequestBody AtualizarPerfilFinanceiroRequest request) {
        return ResponseEntity.ok(service.atualizarPerfilAutenticado(authentication.getName(), request));
    }

    @GetMapping("/preferencias")
    public ResponseEntity<PreferenciasNotificacaoResponse> obterPreferencias(Authentication authentication) {
        return ResponseEntity.ok(service.obterPreferenciasAutenticado(authentication.getName()));
    }

    @PutMapping("/preferencias")
    public ResponseEntity<PreferenciasNotificacaoResponse> atualizarPreferencias(
            Authentication authentication,
            @Valid @RequestBody PreferenciasNotificacaoRequest request) {
        return ResponseEntity.ok(service.atualizarPreferenciasAutenticado(authentication.getName(), request));
    }
}
