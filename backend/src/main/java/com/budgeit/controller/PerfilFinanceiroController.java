package com.budgeit.controller;

import java.util.List;
import java.util.UUID;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.budgeit.entity.PerfilFinanceiro;
import com.budgeit.service.PerfilFinanceiroService;

@RestController
@CrossOrigin
@RequestMapping("/api/perfil-financeiro")
public class PerfilFinanceiroController {

    private final PerfilFinanceiroService service;

    public PerfilFinanceiroController(PerfilFinanceiroService service){
        this.service = service;
    }

    @GetMapping 
    public ResponseEntity<List<PerfilFinanceiro>> findAll(){
        List<PerfilFinanceiro> list = service.findAll();
        return ResponseEntity.ok(list);
    }

    @GetMapping(value = "/{id}")
    public ResponseEntity<PerfilFinanceiro> findById(@PathVariable UUID id){
        
        PerfilFinanceiro obj = service.findById(id);
        return ResponseEntity.ok().body(obj);
        
    }
}
