package com.budgeit.dto.objetivo;

import java.math.BigDecimal;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;

public record AporteObjetivoRequest(
        @NotNull(message = "Valor do aporte é obrigatório")
        @Positive(message = "Valor do aporte deve ser maior que zero")
        BigDecimal valor) {
}
