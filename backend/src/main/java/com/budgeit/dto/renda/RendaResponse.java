package com.budgeit.dto.renda;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.UUID;

import com.budgeit.enums.TipoRenda;

public record RendaResponse(
        UUID idRenda,
        String descricaoRenda,
        BigDecimal valorRenda,
        LocalDate dataRenda,
        TipoRenda tipoRenda) {
}
