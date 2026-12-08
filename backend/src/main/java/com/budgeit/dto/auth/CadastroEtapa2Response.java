package com.budgeit.dto.auth;

import com.budgeit.dto.usuario.UsuarioResponse;

public record CadastroEtapa2Response(
        String token,
        UsuarioResponse usuario,
        String mensagem) {
}
