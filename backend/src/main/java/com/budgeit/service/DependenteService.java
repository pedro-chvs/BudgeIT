package com.budgeit.service;

import java.util.List;
import java.util.UUID;

import org.springframework.stereotype.Service;

import com.budgeit.entity.Dependente;
import com.budgeit.repository.DependenteRepository;

@Service 
public class DependenteService {

    private final DependenteRepository repository;

    public DependenteService(DependenteRepository repository){
        this.repository = repository;
    }

    public List<Dependente> findAll(){
        return repository.findAll();
    }

    public Dependente findById(UUID id){
        return repository.findById(id).orElseThrow(() -> new RuntimeException("Dependente não encontrado")
        );
    }
}
