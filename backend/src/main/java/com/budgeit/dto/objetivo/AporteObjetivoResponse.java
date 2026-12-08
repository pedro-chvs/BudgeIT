package com.budgeit.dto.objetivo;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.UUID;

public record AporteObjetivoResponse(
        UUID idAporte,
        UUID idObjetivo,
        BigDecimal valor,
        LocalDateTime dataAporte,
        BigDecimal valorGuardadoAposAporte) {
}