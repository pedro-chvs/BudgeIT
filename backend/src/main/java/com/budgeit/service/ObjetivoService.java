package com.budgeit.service;

import java.util.List;
import java.util.UUID;

import org.springframework.stereotype.Service;

import com.budgeit.entity.Objetivo;
import com.budgeit.repository.ObjetivoRepository;

@Service 
public class ObjetivoService {

    private final ObjetivoRepository repository;

    public ObjetivoService(ObjetivoRepository repository){
        this.repository = repository;
    }

    public List<Objetivo> findAll(){
        return repository.findAll();
    }

    public Objetivo findById(UUID id){
        return repository.findById(id).orElseThrow(() -> new RuntimeException("Objetivo não encontrado"));
    }
}
