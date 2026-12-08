package com.budgeit.controller;

import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.budgeit.dto.perfil.PreferenciasNotificacaoRequest;
import com.budgeit.dto.perfil.PreferenciasNotificacaoResponse;
import com.budgeit.service.PerfilFinanceiroService;

import jakarta.validation.Valid;

@RestController
@CrossOrigin
@RequestMapping("/api/configuracoes")
public class ConfiguracoesController {

    private final PerfilFinanceiroService perfilFinanceiroService;

    public ConfiguracoesController(PerfilFinanceiroService perfilFinanceiroService) {
        this.perfilFinanceiroService = perfilFinanceiroService;
    }

    @GetMapping("/preferencias")
    public ResponseEntity<PreferenciasNotificacaoResponse> obterPreferencias(Authentication authentication) {
        return ResponseEntity.ok(perfilFinanceiroService.obterPreferenciasAutenticado(authentication.getName()));
    }

    @PutMapping("/preferencias")
    public ResponseEntity<PreferenciasNotificacaoResponse> atualizarPreferencias(
            Authentication authentication,
            @Valid @RequestBody PreferenciasNotificacaoRequest request) {
        return ResponseEntity.ok(
                perfilFinanceiroService.atualizarPreferenciasAutenticado(authentication.getName(), request));
    }
}
