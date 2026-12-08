package com.budgeit.dto.despesa;

import java.util.List;

import com.budgeit.dto.categoria.CategoriaResponse;
import com.budgeit.dto.dashboard.ResumoMensalResponse;
import com.budgeit.dto.dependente.DependenteResponse;
import com.budgeit.dto.perfil.PerfilFinanceiroResponse;

public record ContextoDespesasResponse(
        List<CategoriaResponse> categorias,
        List<DependenteResponse> dependentes,
        PerfilFinanceiroResponse perfilFinanceiro,
        List<ResumoMensalResponse> resumosMensais,
        List<DespesaResponse> despesas) {
}
