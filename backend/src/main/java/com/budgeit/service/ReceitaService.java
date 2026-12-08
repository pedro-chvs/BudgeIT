package com.budgeit.service;

import java.util.List;
import java.util.UUID;

import org.springframework.stereotype.Service;

import com.budgeit.entity.Receita;
import com.budgeit.repository.ReceitaRepository;

@Service 
public class ReceitaService {

    private final ReceitaRepository repository;

    public ReceitaService(ReceitaRepository repository){
        this.repository = repository;
    }

    public List<Receita> findAll(){
        return repository.findAll();
    }

    public Receita findById(UUID id){
        return repository.findById(id).orElseThrow(() -> new RuntimeException("Receita não encontrada"));
    }
}
