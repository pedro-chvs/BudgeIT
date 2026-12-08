package com.budgeit.repository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

import com.budgeit.entity.Despesa;

public interface DespesaRepository extends JpaRepository<Despesa, UUID> {

    List<Despesa> findAllByUsuarioUsuarioId(UUID usuarioId);

    Optional<Despesa> findByIdDespesaAndUsuarioUsuarioId(UUID idDespesa, UUID usuarioId);

    List<Despesa> findAllByUsuarioUsuarioIdAndDataDaDespesaBetween(
            UUID usuarioId, LocalDateTime inicio, LocalDateTime fim);

    List<Despesa> findAllByUsuarioUsuarioIdAndCategoriaIdCategoria(UUID usuarioId, UUID idCategoria);

    List<Despesa> findAllByUsuarioUsuarioIdAndDependenteIdDependente(UUID usuarioId, UUID idDependente);

    void deleteAllByUsuarioUsuarioId(UUID usuarioId);
}