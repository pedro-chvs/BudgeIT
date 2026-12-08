package com.budgeit.dto.categoria;

import java.math.BigDecimal;
import java.util.UUID;

public record CategoriaResponse(
        UUID idCategoria,
        String nomeCategoria,
        BigDecimal limiteMensal,
        boolean personalizada) {
}
