package com.budgeit.dto.dashboard;

import java.math.BigDecimal;
import java.util.UUID;

public record CategoriaResumoDashboardResponse(
        UUID idCategoria,
        String nomeCategoria,
        BigDecimal limiteMensal,
        BigDecimal totalGasto) {
}
