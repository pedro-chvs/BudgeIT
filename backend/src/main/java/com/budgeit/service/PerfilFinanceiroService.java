package com.budgeit.service;

import java.util.List;
import java.util.UUID;

import org.springframework.stereotype.Service;

import com.budgeit.entity.PerfilFinanceiro;
import com.budgeit.repository.PerfilFinanceiroRepository;

@Service 
public class PerfilFinanceiroService {

    private final PerfilFinanceiroRepository repository;

    public PerfilFinanceiroService(PerfilFinanceiroRepository repository){
        this.repository = repository;
    }

     public List<PerfilFinanceiro> findAll(){
        return repository.findAll();
    }

    public PerfilFinanceiro findById(UUID id){
        return repository.findById(id).orElseThrow(() -> new RuntimeException("Perfil financeiro não encontrado")
        );
    }
}
