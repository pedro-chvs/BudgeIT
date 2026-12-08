package com.budgeit.dto.renda;

import java.math.BigDecimal;
import java.util.List;

import com.budgeit.dto.perfil.PerfilFinanceiroResponse;

public record RendasMesResumoResponse(
        String mesReferencia,
        PerfilFinanceiroResponse perfil,
        List<RendaResponse> rendas,
        BigDecimal totalLancadoNoMes,
        BigDecimal rendaTotalDoMes) {
}
