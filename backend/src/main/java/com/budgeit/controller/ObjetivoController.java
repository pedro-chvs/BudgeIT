package com.budgeit.controller;

import java.util.List;
import java.util.UUID;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.budgeit.entity.Objetivo;
import com.budgeit.service.ObjetivoService;

@RestController
@CrossOrigin
@RequestMapping("/api/objetivos")
public class ObjetivoController {

    private final ObjetivoService service;

    public ObjetivoController(ObjetivoService service){
        this.service = service;
    }

    @GetMapping
    public ResponseEntity<List<Objetivo>> findAll(){
        List<Objetivo> list = service.findAll();
        return ResponseEntity.ok(list);
    }

    @GetMapping(value = "/{id}")
    public ResponseEntity<Objetivo> findById(@PathVariable UUID id){
        Objetivo obj = service.findById(id);
        return ResponseEntity.ok().body(obj);
    }

}
