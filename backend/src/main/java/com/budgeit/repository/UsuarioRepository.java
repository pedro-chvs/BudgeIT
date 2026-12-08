package com.budgeit.repository;

import java.util.Optional;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

import com.budgeit.entity.Usuario;

public interface UsuarioRepository extends JpaRepository<Usuario, UUID> {

    Optional<Usuario> findByEmailDoUsuarioIgnoreCase(String emailDoUsuario);

    
    Optional<Usuario> findByEmailDoUsuario(String emailDoUsuario);

    boolean existsByEmailDoUsuario(String emailDoUsuario);

}
