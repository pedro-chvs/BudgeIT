package com.budgeit.repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

import com.budgeit.entity.Dependente;

public interface DependenteRepository extends JpaRepository<Dependente, UUID> {

    List<Dependente> findAllByUsuarioUsuarioId(UUID usuarioId);

    Optional<Dependente> findByIdDependenteAndUsuarioUsuarioId(UUID idDependente, UUID usuarioId);

    long countByUsuarioUsuarioId(UUID usuarioId);

    void deleteAllByUsuarioUsuarioId(UUID usuarioId);
}