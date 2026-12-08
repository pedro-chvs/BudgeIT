package com.budgeit.dto.onboarding;

import java.util.List;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;

public record ConcluirOnboardingRequest(
        @NotNull(message = "Dados principais são obrigatórios")
        @Valid
        DadosPrincipaisOnboardingRequest dadosPrincipais,

        @NotNull(message = "Perfil financeiro é obrigatório")
        @Valid
        PerfilFinanceiroOnboardingRequest perfilFinanceiro,

        @NotNull(message = "Lista de dependentes é obrigatória")
        List<@Valid DependenteOnboardingRequest> dependentes,

        @NotNull(message = "Lista de objetivos é obrigatória")
        List<@Valid ObjetivoOnboardingRequest> objetivos) {
}
