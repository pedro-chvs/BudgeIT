package com.budgeit.dto.onboarding;

import java.math.BigDecimal;

import com.budgeit.enums.Genero;
import com.budgeit.enums.GeneroPet;
import com.budgeit.enums.GrauParentesco;
import com.budgeit.enums.TipoAnimal;
import com.budgeit.enums.TipoDependente;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.Size;

public record DependenteOnboardingRequest(
        @NotBlank(message = "Nome do dependente é obrigatório")
        @Size(max = 100, message = "Nome do dependente deve ter no máximo 100 caracteres")
        String nomeDependente,

        @NotNull(message = "Tipo do dependente é obrigatório")
        TipoDependente tipoDependente,

        GrauParentesco grauParentesco,

        TipoAnimal tipoAnimal,

        Genero genero,

        GeneroPet generoPet,

        @NotNull(message = "Gastos fixos mensais do dependente são obrigatórios")
        @PositiveOrZero(message = "Gastos fixos mensais não podem ser negativos")
        BigDecimal gastosFixosMensais) {
}
