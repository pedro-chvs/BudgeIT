package com.budgeit.dto.auth;

import com.budgeit.dto.usuario.UsuarioResponse;

public record LoginResponse(
        String token,
        String tipo,
        long expiracaoMs,
        UsuarioResponse usuario) {
}
