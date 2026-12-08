package com.budgeit.dto.dashboard;

import java.math.BigDecimal;
import java.util.UUID;

public record ResumoMensalResponse(
        UUID idResumo,
        String mesReferencia,
        BigDecimal rendaTotal,
        BigDecimal totalDespesas,
        BigDecimal totalGastosFixos,
        BigDecimal valorPoupado,
        BigDecimal totalEssenciais,
        BigDecimal totalNaoEssenciais) {
}
