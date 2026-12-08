package com.budgeit.repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

import com.budgeit.entity.Categoria;

public interface CategoriaRepository extends JpaRepository<Categoria, UUID> {

    List<Categoria> findAllByUsuarioUsuarioId(UUID usuarioId);

    Optional<Categoria> findByIdCategoriaAndUsuarioUsuarioId(UUID idCategoria, UUID usuarioId);

    boolean existsByNomeCategoriaIgnoreCaseAndUsuarioUsuarioId(String nomeCategoria, UUID usuarioId);

    void deleteAllByUsuarioUsuarioId(UUID usuarioId);
}