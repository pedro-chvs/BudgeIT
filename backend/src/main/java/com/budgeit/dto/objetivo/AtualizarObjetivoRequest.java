package com.budgeit.dto.objetivo;

import java.math.BigDecimal;
import java.time.LocalDate;

import com.budgeit.enums.CategoriaObjetivo;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

public record AtualizarObjetivoRequest(
        @NotNull(message = "Categoria do objetivo é obrigatória")
        CategoriaObjetivo categoriaObjetivo,

        @NotNull(message = "Valor do objetivo é obrigatório")
        @Positive(message = "Valor do objetivo deve ser maior que zero")
        BigDecimal valorObjetivo,

        @NotNull(message = "Data limite do objetivo é obrigatória")
        LocalDate dataLimite,

        @NotBlank(message = "Motivo do objetivo é obrigatório")
        @Size(max = 500, message = "Motivo deve ter no máximo 500 caracteres")
        String motivo,

        boolean objetivoFinal) {
}