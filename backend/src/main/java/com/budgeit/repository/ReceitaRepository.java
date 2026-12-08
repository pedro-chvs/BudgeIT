package com.budgeit.repository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

import com.budgeit.entity.Receita;

public interface ReceitaRepository extends JpaRepository<Receita, UUID> {

    List<Receita> findAllByUsuarioUsuarioId(UUID usuarioId);

    Optional<Receita> findByIdAndUsuarioUsuarioId(UUID id, UUID usuarioId);

    List<Receita> findAllByUsuarioUsuarioIdAndDataBetween(
            UUID usuarioId, LocalDateTime inicio, LocalDateTime fim);

    void deleteAllByUsuarioUsuarioId(UUID usuarioId);
}