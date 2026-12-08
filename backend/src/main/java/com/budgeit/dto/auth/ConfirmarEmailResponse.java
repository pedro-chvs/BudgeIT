package com.budgeit.dto.auth;

public record ConfirmarEmailResponse(
        String email,
        boolean emailVerificado,
        String tokenCadastro,
        String mensagem) {
}
