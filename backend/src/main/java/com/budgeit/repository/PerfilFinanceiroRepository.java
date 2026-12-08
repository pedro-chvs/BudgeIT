package com.budgeit.repository;

import java.util.Optional;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

import com.budgeit.entity.PerfilFinanceiro;

public interface PerfilFinanceiroRepository extends JpaRepository<PerfilFinanceiro, UUID> {

    Optional<PerfilFinanceiro> findByUsuario_UsuarioId(UUID usuarioId);

    boolean existsByUsuarioUsuarioId(UUID usuarioId);

    void deleteByUsuarioUsuarioId(UUID usuarioId);

    Optional<PerfilFinanceiro> findByUsuario_EmailDoUsuarioIgnoreCase(String emailDoUsuario);
}


