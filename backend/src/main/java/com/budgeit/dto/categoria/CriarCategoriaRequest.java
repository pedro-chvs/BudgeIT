package com.budgeit.dto.categoria;

import java.math.BigDecimal;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.Size;

public record CriarCategoriaRequest(
        @NotBlank(message = "Nome da categoria é obrigatório")
        @Size(max = 80, message = "Nome da categoria deve ter no máximo 80 caracteres")
        String nomeCategoria,

        @NotNull(message = "Limite mensal é obrigatório")
        @PositiveOrZero(message = "Limite mensal não pode ser negativo")
        BigDecimal limiteMensal) {
}
