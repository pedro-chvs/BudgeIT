package com.budgeit.dto.objetivo;

import java.math.BigDecimal;

public record ResumoPoupancaObjetivosResponse(
        BigDecimal totalPoupado,
        BigDecimal totalDistribuido,
        BigDecimal poupadoLivre,
        boolean totalPoupadoNegativo,
        boolean possuiPoupadoLivre) {
}