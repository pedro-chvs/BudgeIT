package com.budgeit.dto.perfil;

public record PreferenciasNotificacaoResponse(
        boolean alertaTeto80,
        boolean alertaTeto90,
        boolean alertaTeto100,
        boolean notificacaoExcessoTeto,
        boolean alertaLimiteCategoria) {
}
