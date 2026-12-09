package com.budgeit.dto.perfil;

import java.math.BigDecimal;

import com.budgeit.enums.TipoRenda;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PositiveOrZero;

public record AtualizarPerfilFinanceiroRequest(
        @NotNull(message = "Tipo de renda é obrigatório")
        TipoRenda tipoRenda,

        @PositiveOrZero(message = "Renda mensal não pode ser negativa")
        BigDecimal rendaMensal,

        @PositiveOrZero(message = "Gastos fixos mensais não podem ser negativos")
        BigDecimal gastosFixosMensais,

        @NotNull(message = "Meta de economia mensal é obrigatória")
        @PositiveOrZero(message = "Meta de economia mensal não pode ser negativa")
        BigDecimal metaEconomiaMensal,

        @NotNull(message = "Teto de gastos global é obrigatório")
        @PositiveOrZero(message = "Teto de gastos global não pode ser negativo")
        BigDecimal tetoGastosGlobal) {
}
