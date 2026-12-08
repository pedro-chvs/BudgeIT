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
import org.springframework.web.bind.annotation.RequestMethod;
import org.springframework.web.bind.annotation.RestController;

import com.budgeit.dto.objetivo.AporteObjetivoRequest;
import com.budgeit.dto.objetivo.AporteObjetivoResponse;
import com.budgeit.dto.objetivo.AtualizarObjetivoRequest;
import com.budgeit.dto.objetivo.CriarObjetivoRequest;
import com.budgeit.dto.objetivo.ObjetivoResponse;
import com.budgeit.dto.objetivo.ResumoPoupancaObjetivosResponse;
import com.budgeit.service.ObjetivoService;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/objetivos")
public class ObjetivoController {

    private final ObjetivoService service;

    public ObjetivoController(ObjetivoService service) {
        this.service = service;
    }

    @GetMapping
    public ResponseEntity<List<ObjetivoResponse>> listar() {
        return ResponseEntity.ok(service.listarDoUsuarioAutenticado());
    }

    @GetMapping("/resumo-poupanca")
    public ResponseEntity<ResumoPoupancaObjetivosResponse> obterResumoPoupanca() {
        return ResponseEntity.ok(service.obterResumoPoupanca());
    }

    @GetMapping("/aportes")
    public ResponseEntity<List<AporteObjetivoResponse>> listarTodosAportes() {
        return ResponseEntity.ok(service.listarTodosAportesDoUsuario());
    }

    @GetMapping("/{id}")
    public ResponseEntity<ObjetivoResponse> buscarPorId(@PathVariable UUID id) {
        return ResponseEntity.ok(service.buscarPorId(id));
    }

    @PostMapping
    public ResponseEntity<ObjetivoResponse> criar(@Valid @RequestBody CriarObjetivoRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(service.criar(request));
    }

    @PutMapping("/{id}")
    public ResponseEntity<ObjetivoResponse> atualizar(
            @PathVariable UUID id,
            @Valid @RequestBody AtualizarObjetivoRequest request) {
        return ResponseEntity.ok(service.atualizar(id, request));
    }

    @RequestMapping(
            path = { "/{id}/objetivo-final", "/{id}/definir-final", "/{id}/final" },
            method = { RequestMethod.PATCH, RequestMethod.PUT })
    public ResponseEntity<ObjetivoResponse> definirComoObjetivoFinal(@PathVariable UUID id) {
        return ResponseEntity.ok(service.definirComoObjetivoFinal(id));
    }

    @RequestMapping(
            path = { "/{id}/aportes", "/{id}/aporte", "/{id}/adicionar-valor" },
            method = { RequestMethod.POST, RequestMethod.PATCH })
    public ResponseEntity<ObjetivoResponse> adicionarAporte(
            @PathVariable UUID id,
            @Valid @RequestBody AporteObjetivoRequest request) {
        return ResponseEntity.ok(service.adicionarAporte(id, request));
    }

    @GetMapping("/{id}/aportes")
    public ResponseEntity<List<AporteObjetivoResponse>> listarHistoricoAportes(@PathVariable UUID id) {
        return ResponseEntity.ok(service.listarHistoricoAportes(id));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> excluir(@PathVariable UUID id) {
        service.excluir(id);
        return ResponseEntity.noContent().build();
    }
}