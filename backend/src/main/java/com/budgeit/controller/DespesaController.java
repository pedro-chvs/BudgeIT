package com.budgeit.controller;

import java.util.List;
import java.util.UUID;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.budgeit.entity.Despesa;
import com.budgeit.service.DespesaService;

@RestController
@CrossOrigin
@RequestMapping("/api/despesas")
public class DespesaController {

    private final DespesaService service;

    public DespesaController(DespesaService service){
        this.service = service;
    }

    @GetMapping
    public ResponseEntity<List<Despesa>> findAll(){
        List<Despesa> list = service.findAll();
        return ResponseEntity.ok(list);
    } 

    @GetMapping(value = "/{id}")
    public ResponseEntity<Despesa> findById(@PathVariable UUID id){
        
        Despesa obj = service.findById(id);
        return ResponseEntity.ok().body(obj);
    }

}
