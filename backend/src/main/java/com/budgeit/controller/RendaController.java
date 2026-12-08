package com.budgeit.controller;

import java.util.List;
import java.util.UUID;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.budgeit.dto.renda.AtualizarRendaRequest;
import com.budgeit.dto.renda.CriarRendaRequest;
import com.budgeit.dto.renda.RendaResponse;
import com.budgeit.dto.renda.RendasMesResumoResponse;
import com.budgeit.enums.TipoRenda;
import com.budgeit.service.RendaService;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/rendas")
public class RendaController {

    private final RendaService service;

    public RendaController(RendaService service) {
        this.service = service;
    }

    @GetMapping
    public ResponseEntity<List<RendaResponse>> listar(
            @RequestParam(required = false) String mesReferencia,
            @RequestParam(required = false) TipoRenda tipoRenda) {
        return ResponseEntity.ok(service.listar(mesReferencia, tipoRenda));
    }

    @GetMapping("/resumo")
    public ResponseEntity<RendasMesResumoResponse> obterResumoMensal(
            @RequestParam(required = false) String mesReferencia) {
        return ResponseEntity.ok(service.obterResumoMensal(mesReferencia));
    }

    @GetMapping("/{id}")
    public ResponseEntity<RendaResponse> buscarPorId(@PathVariable UUID id) {
        return ResponseEntity.ok(service.buscarPorId(id));
    }

    @PostMapping
    public ResponseEntity<RendaResponse> criar(@Valid @RequestBody CriarRendaRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(service.criar(request));
    }

    @PutMapping("/{id}")
    public ResponseEntity<RendaResponse> atualizar(
            @PathVariable UUID id,
            @Valid @RequestBody AtualizarRendaRequest request) {
        return ResponseEntity.ok(service.atualizar(id, request));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> excluir(@PathVariable UUID id) {
        service.excluir(id);
        return ResponseEntity.noContent().build();
    }
}