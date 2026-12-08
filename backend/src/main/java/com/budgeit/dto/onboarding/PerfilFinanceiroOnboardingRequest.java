package com.budgeit.dto.onboarding;

import java.math.BigDecimal;

import com.budgeit.enums.TipoRenda;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.PositiveOrZero;

public record PerfilFinanceiroOnboardingRequest(
        @NotNull(message = "Tipo de renda é obrigatório")
        TipoRenda tipoRenda,

        @NotNull(message = "Renda mensal é obrigatória")
        @Positive(message = "Renda mensal deve ser maior que zero")
        BigDecimal rendaMensal,

        @NotNull(message = "Gastos fixos mensais são obrigatórios")
        @PositiveOrZero(message = "Gastos fixos mensais não podem ser negativos")
        BigDecimal gastosFixosMensais) {
}
