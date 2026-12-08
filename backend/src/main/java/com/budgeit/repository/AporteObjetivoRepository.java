package com.budgeit.repository;

import java.util.List;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

import com.budgeit.entity.AporteObjetivo;

public interface AporteObjetivoRepository extends JpaRepository<AporteObjetivo, UUID> {

    List<AporteObjetivo> findAllByObjetivoIdObjetivoAndUsuarioUsuarioIdOrderByDataAporteDesc(
            UUID idObjetivo,
            UUID usuarioId);

    List<AporteObjetivo> findAllByUsuarioUsuarioIdOrderByDataAporteDesc(UUID usuarioId);

    void deleteAllByObjetivoIdObjetivoAndUsuarioUsuarioId(UUID idObjetivo, UUID usuarioId);

    void deleteAllByUsuarioUsuarioId(UUID usuarioId);
}