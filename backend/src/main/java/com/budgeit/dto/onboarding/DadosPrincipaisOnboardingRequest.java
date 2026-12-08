package com.budgeit.dto.onboarding;

import com.budgeit.enums.EstadoCivil;
import com.budgeit.enums.Uf;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record DadosPrincipaisOnboardingRequest(
        @NotNull(message = "Estado civil é obrigatório")
        EstadoCivil estadoCivil,

        @NotBlank(message = "Celular é obrigatório")
        @Size(max = 20, message = "Celular deve ter no máximo 20 caracteres")
        String celular,

        @NotNull(message = "UF é obrigatória")
        Uf uf,

        @NotBlank(message = "Cidade é obrigatória")
        @Size(max = 100, message = "Cidade deve ter no máximo 100 caracteres")
        String cidade) {
}
