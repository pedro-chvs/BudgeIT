package com.budgeit.controller;

import java.util.List;
import java.util.UUID;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.budgeit.entity.Receita;
import com.budgeit.service.ReceitaService;

@RestController
@RequestMapping(value = "/receitas")
public class ReceitaController {

    private final ReceitaService service;

    public ReceitaController(ReceitaService service){
        this.service = service;
    }

    @GetMapping
    public ResponseEntity<List<Receita>> findAll(){
        List<Receita> list = service.findAll();
        return ResponseEntity.ok(list);
    } 

    @GetMapping(value = "/{id}")
    public ResponseEntity<Receita> findById(@PathVariable UUID id){
        
        Receita obj = service.findById(id);
        return ResponseEntity.ok().body(obj);
    }

}
