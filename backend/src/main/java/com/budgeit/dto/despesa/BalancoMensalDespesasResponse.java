package com.budgeit.dto.despesa;

import java.math.BigDecimal;

public record BalancoMensalDespesasResponse(
        String mesReferencia,
        BigDecimal totalDespesas,
        BigDecimal totalEssenciais,
        BigDecimal totalNaoEssenciais,
        BigDecimal percentualEssenciais,
        BigDecimal percentualNaoEssenciais,
        long quantidadeDespesas) {
}