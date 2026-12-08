package com.budgeit.repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

import com.budgeit.entity.TokenEmail;
import com.budgeit.enums.TipoToken;

public interface TokenEmailRepository extends JpaRepository<TokenEmail, UUID> {

    Optional<TokenEmail> findFirstByUsuarioUsuarioIdAndTipoTokenAndUsadoFalseOrderByExpiraEmDesc(
            UUID usuarioId,
            TipoToken tipoToken);

    List<TokenEmail> findAllByUsuarioUsuarioIdAndTipoTokenAndUsadoFalse(
            UUID usuarioId,
            TipoToken tipoToken);

    Optional<TokenEmail> findByValorTokenAndTipoToken(String valorToken, TipoToken tipoToken);

    void deleteAllByUsuarioUsuarioId(UUID usuarioId);
}
