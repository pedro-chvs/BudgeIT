package com.budgeit.controller;

import java.util.List;
import java.util.UUID;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.budgeit.entity.Renda;
import com.budgeit.service.RendaService;

@RestController
@CrossOrigin
@RequestMapping("/api/rendas")
public class RendaController {

    private final RendaService service;

    public RendaController(RendaService service) {
        this.service = service;
    }

    @GetMapping
    public ResponseEntity<List<Renda>> findAll() {
        List<Renda> rendas = service.findAll();
        return ResponseEntity.ok(rendas);
    }

    @GetMapping("/{id}")
    public ResponseEntity<Renda> findById(@PathVariable UUID id) {
        Renda renda = service.findById(id);
        return ResponseEntity.ok(renda);
    }
}
