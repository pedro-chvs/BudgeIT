package com.budgeit.dto.despesa;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

public record DespesaResponse(
        UUID idDespesa,
        BigDecimal valorDespesa,
        LocalDate dataDespesa,
        boolean essencial,
        String observacao,
        List<String> tags,
        UUID idCategoria,
        UUID idDependente) {
}
