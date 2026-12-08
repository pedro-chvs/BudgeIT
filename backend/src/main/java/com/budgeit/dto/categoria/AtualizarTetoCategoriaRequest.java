package com.budgeit.dto.categoria;

import java.math.BigDecimal;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PositiveOrZero;

public record AtualizarTetoCategoriaRequest(
        @NotNull(message = "Limite mensal é obrigatório")
        @PositiveOrZero(message = "Limite mensal não pode ser negativo")
        BigDecimal limiteMensal) {
}
