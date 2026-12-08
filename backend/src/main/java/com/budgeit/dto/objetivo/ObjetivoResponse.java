package com.budgeit.dto.objetivo;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.UUID;

import com.budgeit.enums.CategoriaObjetivo;

public record ObjetivoResponse(
        UUID idObjetivo,
        CategoriaObjetivo categoriaObjetivo,
        BigDecimal valorObjetivo,
        BigDecimal valorGuardado,
        LocalDate dataLimite,
        String motivo,
        boolean objetivoFinal) {
}
