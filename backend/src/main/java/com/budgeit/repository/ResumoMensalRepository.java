package com.budgeit.repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

import com.budgeit.entity.ResumoMensal;

public interface ResumoMensalRepository extends JpaRepository<ResumoMensal, UUID> {

    List<ResumoMensal> findAllByUsuarioUsuarioIdOrderByMesReferenciaAsc(UUID usuarioId);

    Optional<ResumoMensal> findByUsuarioUsuarioIdAndMesReferencia(UUID usuarioId, String mesReferencia);

    void deleteAllByUsuarioUsuarioId(UUID usuarioId);
}