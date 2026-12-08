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

import com.budgeit.dto.despesa.AtualizarDespesaRequest;
import com.budgeit.dto.despesa.BalancoMensalDespesasResponse;
import com.budgeit.dto.despesa.ContextoDespesasResponse;
import com.budgeit.dto.despesa.CriarDespesaRequest;
import com.budgeit.dto.despesa.DespesaResponse;
import com.budgeit.dto.despesa.ValidacaoTetoDespesaResponse;
import com.budgeit.dto.despesa.ValidarTetoDespesaRequest;
import com.budgeit.service.DespesaService;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/despesas")
public class DespesaController {

    private final DespesaService service;

    public DespesaController(DespesaService service) {
        this.service = service;
    }

    @GetMapping
    public ResponseEntity<List<DespesaResponse>> listar(
            @RequestParam(required = false) String mesReferencia,
            @RequestParam(required = false) UUID idCategoria,
            @RequestParam(required = false) UUID idDependente,
            @RequestParam(required = false) Boolean somenteUsuario,
            @RequestParam(required = false) Boolean essencial,
            @RequestParam(required = false) String tag) {
        return ResponseEntity.ok(
                service.listarComFiltros(mesReferencia, idCategoria, idDependente, somenteUsuario, essencial, tag));
    }

    @GetMapping("/contexto")
    public ResponseEntity<ContextoDespesasResponse> obterContexto(
            @RequestParam(required = false) String mesReferencia) {
        return ResponseEntity.ok(service.obterContexto(mesReferencia));
    }

    @GetMapping("/balanco")
    public ResponseEntity<BalancoMensalDespesasResponse> obterBalancoMensal(
            @RequestParam(required = false) String mesReferencia) {
        return ResponseEntity.ok(service.obterBalancoMensal(mesReferencia));
    }

    @PostMapping("/validar-teto")
    public ResponseEntity<ValidacaoTetoDespesaResponse> validarTeto(
            @Valid @RequestBody ValidarTetoDespesaRequest request) {
        return ResponseEntity.ok(service.validarTeto(request));
    }

    @GetMapping("/{id}")
    public ResponseEntity<DespesaResponse> buscarPorId(@PathVariable UUID id) {
        return ResponseEntity.ok(service.buscarPorId(id));
    }

    @PostMapping
    public ResponseEntity<DespesaResponse> criar(
            @Valid @RequestBody CriarDespesaRequest request,
            @RequestParam(defaultValue = "true") boolean confirmarExcesso) {
        return ResponseEntity.status(HttpStatus.CREATED).body(service.criar(request, confirmarExcesso));
    }

    @PutMapping("/{id}")
    public ResponseEntity<DespesaResponse> atualizar(
            @PathVariable UUID id,
            @Valid @RequestBody AtualizarDespesaRequest request,
            @RequestParam(defaultValue = "true") boolean confirmarExcesso) {
        return ResponseEntity.ok(service.atualizar(id, request, confirmarExcesso));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> excluir(@PathVariable UUID id) {
        service.excluir(id);
        return ResponseEntity.noContent().build();
    }
}