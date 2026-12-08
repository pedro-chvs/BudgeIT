package com.budgeit.service;

import java.util.List;
import java.util.UUID;

import org.springframework.stereotype.Service;

import com.budgeit.entity.Despesa;
import com.budgeit.repository.DespesaRepository;

@Service 
public class DespesaService {

    private final DespesaRepository repository;

    public DespesaService(DespesaRepository repository){
        this.repository = repository;
    }

    public List<Despesa> findAll(){
        return repository.findAll();
    }

    public Despesa findById(UUID id){
        return repository.findById(id).orElseThrow(() -> new RuntimeException("Despesa não encontrada")
        );
    }
}
