package com.budgeit.dto.perfil;

import jakarta.validation.constraints.NotNull;

public record PreferenciasNotificacaoRequest(
        @NotNull(message = "Preferência de alerta de 80% do teto é obrigatória")
        Boolean alertaTeto80,

        @NotNull(message = "Preferência de alerta de 90% do teto é obrigatória")
        Boolean alertaTeto90,

        @NotNull(message = "Preferência de alerta de 100% do teto é obrigatória")
        Boolean alertaTeto100,

        @NotNull(message = "Preferência de notificação de excesso de teto é obrigatória")
        Boolean notificacaoExcessoTeto,

        @NotNull(message = "Preferência de alerta de limite por categoria é obrigatória")
        Boolean alertaLimiteCategoria) {
}
