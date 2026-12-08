package com.budgeit.dto.dashboard;

import java.math.BigDecimal;
import java.util.List;

import com.budgeit.dto.perfil.PerfilFinanceiroResponse;

public record DashboardResumoResponse(
        PerfilFinanceiroResponse perfil,
        ResumoMensalResponse resumoAtual,
        List<ResumoMensalResponse> historicoResumos,
        List<String> mesesEncerradosNoAcesso,
        BigDecimal totalPoupadoAcumulado,
        BigDecimal saldoMesAtual,
        List<CategoriaResumoDashboardResponse> categoriasResumo) {
}
