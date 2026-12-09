package com.budgeit.dto.despesa;

import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;

public record ValidacaoTetoDespesaResponse(
        String mesReferencia,
        UUID idCategoria,
        String nomeCategoria,
        BigDecimal limiteCategoria,
        BigDecimal gastoAtualCategoria,
        BigDecimal gastoProjetadoCategoria,
        BigDecimal excessoCategoria,
        BigDecimal percentualCategoria,
        boolean tetoCategoriaAtingido,
        boolean tetoCategoriaUltrapassado,
        BigDecimal tetoGlobal,
        BigDecimal gastoAtualGlobal,
        BigDecimal gastoProjetadoGlobal,
        BigDecimal excessoGlobal,
        BigDecimal percentualGlobal,
        boolean tetoGlobalAtingido,
        boolean tetoGlobalUltrapassado,
        boolean requerConfirmacao,
        List<String> alertas) {
}