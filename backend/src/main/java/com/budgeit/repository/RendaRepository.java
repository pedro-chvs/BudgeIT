package com.budgeit.repository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

import com.budgeit.entity.Renda;

public interface RendaRepository extends JpaRepository<Renda, UUID> {

    List<Renda> findAllByUsuarioUsuarioId(UUID usuarioId);

    Optional<Renda> findByIdRendaAndUsuarioUsuarioId(UUID idRenda, UUID usuarioId);

    List<Renda> findAllByUsuarioUsuarioIdAndDataRendaBetween(
            UUID usuarioId, LocalDate inicio, LocalDate fim);

    void deleteAllByUsuarioUsuarioId(UUID usuarioId);
}