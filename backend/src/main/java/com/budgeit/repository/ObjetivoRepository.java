package com.budgeit.repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

import com.budgeit.entity.Objetivo;

public interface ObjetivoRepository extends JpaRepository<Objetivo, UUID> {

    List<Objetivo> findByUsuario_UsuarioId(UUID usuarioId);

    boolean existsByUsuario_UsuarioIdAndObjetivoFinalTrue(UUID usuarioId);

      List<Objetivo> findAllByUsuarioUsuarioId(UUID usuarioId);

    Optional<Objetivo> findByIdObjetivoAndUsuarioUsuarioId(UUID idObjetivo, UUID usuarioId);

    long countByUsuarioUsuarioId(UUID usuarioId);

    void deleteAllByUsuarioUsuarioId(UUID usuarioId);
    
}
