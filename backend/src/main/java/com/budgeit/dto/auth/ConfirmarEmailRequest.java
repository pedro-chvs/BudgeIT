package com.budgeit.dto.auth;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;

public record ConfirmarEmailRequest(
        @NotBlank(message = "E-mail é obrigatório")
        @Email(message = "E-mail inválido")
        String email,

        @NotBlank(message = "Código de ativação é obrigatório")
        @Pattern(regexp = "^\\d{6}$", message = "O código de ativação deve conter exatamente 6 dígitos numéricos")
        String codigo) {
}
