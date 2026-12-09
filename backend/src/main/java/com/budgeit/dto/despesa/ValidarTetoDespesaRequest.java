package com.budgeit.dto.despesa;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.UUID;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;

public record ValidarTetoDespesaRequest(
        @NotNull(message = "Valor da despesa é obrigatório")
        @Positive(message = "Valor da despesa deve ser maior que zero")
        BigDecimal valorDespesa,

        @NotNull(message = "Data da despesa é obrigatória")
        LocalDate dataDespesa,

        @NotNull(message = "Categoria da despesa é obrigatória")
        UUID idCategoria,

        UUID idDespesaIgnorada) {
}