package com.budgeit.dto.renda;

import java.math.BigDecimal;
import java.time.LocalDate;

import com.budgeit.enums.TipoRenda;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

public record AtualizarRendaRequest(
        @NotBlank(message = "Descrição da renda é obrigatória")
        @Size(max = 150, message = "Descrição da renda deve ter no máximo 150 caracteres")
        String descricaoRenda,

        @NotNull(message = "Valor da renda é obrigatório")
        @Positive(message = "Valor da renda deve ser maior que zero")
        BigDecimal valorRenda,

        @NotNull(message = "Data da renda é obrigatória")
        LocalDate dataRenda,

        @NotNull(message = "Tipo de renda é obrigatório")
        TipoRenda tipoRenda) {
}
