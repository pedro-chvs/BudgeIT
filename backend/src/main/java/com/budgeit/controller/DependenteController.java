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
import org.springframework.web.bind.annotation.RestController;

import com.budgeit.dto.dependente.AtualizarDependenteRequest;
import com.budgeit.dto.dependente.CriarDependenteRequest;
import com.budgeit.dto.dependente.DependenteResponse;
import com.budgeit.service.DependenteService;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/dependentes")
public class DependenteController {

    private final DependenteService service;

    public DependenteController(DependenteService service) {
        this.service = service;
    }

    @GetMapping
    public ResponseEntity<List<DependenteResponse>> listar() {
        return ResponseEntity.ok(service.listarDoUsuarioAutenticado());
    }

    @GetMapping("/{id}")
    public ResponseEntity<DependenteResponse> buscarPorId(@PathVariable UUID id) {
        return ResponseEntity.ok(service.buscarPorId(id));
    }

    @PostMapping
    public ResponseEntity<DependenteResponse> criar(@Valid @RequestBody CriarDependenteRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(service.criar(request));
    }

    @PutMapping("/{id}")
    public ResponseEntity<DependenteResponse> atualizar(
            @PathVariable UUID id,
            @Valid @RequestBody AtualizarDependenteRequest request) {
        return ResponseEntity.ok(service.atualizar(id, request));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> excluir(@PathVariable UUID id) {
        service.excluir(id);
        return ResponseEntity.noContent().build();
    }
}