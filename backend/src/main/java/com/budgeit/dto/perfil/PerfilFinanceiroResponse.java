package com.budgeit.dto.perfil;

import java.math.BigDecimal;
import java.util.UUID;

import com.budgeit.enums.TipoRenda;

public record PerfilFinanceiroResponse(
        UUID idPerfil,
        TipoRenda tipoRenda,
        BigDecimal rendaMensal,
        BigDecimal gastosFixosMensais,
        BigDecimal metaEconomiaMensal,
        BigDecimal tetoGastosGlobal) {
}
