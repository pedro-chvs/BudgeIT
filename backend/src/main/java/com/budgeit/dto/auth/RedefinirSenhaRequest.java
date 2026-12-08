package com.budgeit.dto.auth;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record RedefinirSenhaRequest(
        @NotBlank(message = "Token é obrigatório")
        String token,

        @NotBlank(message = "Nova senha é obrigatória")
        @Size(min = 6, max = 128, message = "Nova senha deve ter entre 6 e 128 caracteres")
        String novaSenha,

        @NotBlank(message = "Confirmação da senha é obrigatória")
        String confirmacaoSenha) {
}
