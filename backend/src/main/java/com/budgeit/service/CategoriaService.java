package com.budgeit.service;

import java.util.List;
import java.util.UUID;

import org.springframework.stereotype.Service;

import com.budgeit.entity.Categoria;

import com.budgeit.repository.CategoriaRepository;

@Service 
public class CategoriaService {

    private final CategoriaRepository repository;

    public CategoriaService(CategoriaRepository repository){
        this.repository = repository;
    }

    public List<Categoria> findAll(){
        return repository.findAll();
    }

    public Categoria findById(UUID id){
        return repository.findById(id).orElseThrow(() -> new RuntimeException("Categoria não encontrada")
        );
    }
}
