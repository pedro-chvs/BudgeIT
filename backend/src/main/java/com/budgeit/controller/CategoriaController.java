package com.budgeit.controller;

import java.util.List;
import java.util.UUID;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.budgeit.entity.Categoria;
import com.budgeit.service.CategoriaService;

@RestController
@CrossOrigin
@RequestMapping("/api/categorias")
public class CategoriaController {

    private final CategoriaService service;

    CategoriaController(CategoriaService service) {
        this.service = service;
    }

    @GetMapping
    public ResponseEntity<List<Categoria>> findAll(){
        List<Categoria> list = service.findAll();
        return ResponseEntity.ok(list);
    } 

    @GetMapping(value = "/{id}")
    public ResponseEntity<Categoria> findById(@PathVariable UUID id){
        
        Categoria obj = service.findById(id);
        return ResponseEntity.ok().body(obj);
    }
}
