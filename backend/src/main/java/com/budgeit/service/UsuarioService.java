package com.budgeit.service;

import java.util.List;
import java.util.UUID;

import org.springframework.stereotype.Service;

import com.budgeit.entity.Usuario;
import com.budgeit.repository.UsuarioRepository;

@Service 
public class UsuarioService {

    private final UsuarioRepository repository;

    public UsuarioService(UsuarioRepository repository){
        this.repository = repository;
    }

    public List<Usuario> findAll(){
        return repository.findAll();
    }

    public Usuario findById(UUID id){
        return repository.findById(id).orElseThrow(() -> new RuntimeException("Usuário não encontrado")
        );
    }
}
