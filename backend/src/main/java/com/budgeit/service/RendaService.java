package com.budgeit.service;

import java.util.List;
import java.util.UUID;

import org.springframework.stereotype.Service;

import com.budgeit.entity.Renda;
import com.budgeit.repository.RendaRepository;

@Service
public class RendaService {

    private final RendaRepository repository;

    public RendaService(RendaRepository repository) {
        this.repository = repository;
    }

    public List<Renda> findAll() {
        return repository.findAll();
    }

    public Renda findById(UUID id) {
        return repository.findById(id)
                .orElseThrow(() -> new RuntimeException("Renda não encontrada"));
    }
}
