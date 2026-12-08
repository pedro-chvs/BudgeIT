package com.budgeit.dto.despesa;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

public record AtualizarDespesaRequest(
        @NotNull(message = "Valor da despesa é obrigatório")
        @Positive(message = "Valor da despesa deve ser maior que zero")
        BigDecimal valorDespesa,

        @NotNull(message = "Data da despesa é obrigatória")
        LocalDate dataDespesa,

        @NotNull(message = "Classificação essencial ou não essencial é obrigatória")
        Boolean essencial,

        @NotBlank(message = "Observação da despesa é obrigatória")
        @Size(max = 255, message = "Observação deve ter no máximo 255 caracteres")
        String observacao,

        List<@NotBlank(message = "Tag não pode ser vazia") @Size(max = 50, message = "Tag deve ter no máximo 50 caracteres") String> tags,

        @NotNull(message = "Categoria da despesa é obrigatória")
        UUID idCategoria,

        UUID idDependente) {
}
