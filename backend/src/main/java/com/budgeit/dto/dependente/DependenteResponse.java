package com.budgeit.dto.dependente;

import java.math.BigDecimal;
import java.util.UUID;

import com.budgeit.enums.Genero;
import com.budgeit.enums.GeneroPet;
import com.budgeit.enums.GrauParentesco;
import com.budgeit.enums.TipoAnimal;
import com.budgeit.enums.TipoDependente;

public record DependenteResponse(
        UUID idDependente,
        String nomeDependente,
        TipoDependente tipoDependente,
        GrauParentesco grauParentesco,
        TipoAnimal tipoAnimal,
        Genero genero,
        GeneroPet generoPet,
        BigDecimal gastosFixosMensais) {
}
