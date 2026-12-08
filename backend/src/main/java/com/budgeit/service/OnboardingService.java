package com.budgeit.service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.ArrayList;
import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.budgeit.dto.onboarding.ConcluirOnboardingRequest;
import com.budgeit.dto.onboarding.ConcluirOnboardingResponse;
import com.budgeit.dto.onboarding.DadosPrincipaisOnboardingRequest;
import com.budgeit.dto.onboarding.DependenteOnboardingRequest;
import com.budgeit.dto.onboarding.ObjetivoOnboardingRequest;
import com.budgeit.dto.onboarding.PerfilFinanceiroOnboardingRequest;
import com.budgeit.entity.Dependente;
import com.budgeit.entity.Objetivo;
import com.budgeit.entity.PerfilFinanceiro;
import com.budgeit.entity.PreferenciasNotificacao;
import com.budgeit.entity.Usuario;
import com.budgeit.enums.TipoDependente;
import com.budgeit.exception.RegraNegocioException;
import com.budgeit.repository.DependenteRepository;
import com.budgeit.repository.ObjetivoRepository;
import com.budgeit.repository.PerfilFinanceiroRepository;
import com.budgeit.repository.UsuarioRepository;

import jakarta.persistence.EntityNotFoundException;

@Service
public class OnboardingService {

    private static final BigDecimal PERCENTUAL_META_INICIAL = new BigDecimal("0.20");
    private static final String MENSAGEM_SUCESSO = "Perfil inicial configurado com sucesso.";
    private static final String MENSAGEM_USUARIO_NAO_ENCONTRADO = "Usuário autenticado não encontrado.";

    private final UsuarioRepository usuarioRepository;
    private final PerfilFinanceiroRepository perfilFinanceiroRepository;
    private final DependenteRepository dependenteRepository;
    private final ObjetivoRepository objetivoRepository;

    public OnboardingService(
            UsuarioRepository usuarioRepository,
            PerfilFinanceiroRepository perfilFinanceiroRepository,
            DependenteRepository dependenteRepository,
            ObjetivoRepository objetivoRepository) {
        this.usuarioRepository = usuarioRepository;
        this.perfilFinanceiroRepository = perfilFinanceiroRepository;
        this.dependenteRepository = dependenteRepository;
        this.objetivoRepository = objetivoRepository;
    }

    @Transactional
    public ConcluirOnboardingResponse concluirOnboarding(
            String emailAutenticado,
            ConcluirOnboardingRequest request) {

        Usuario usuario = buscarUsuarioAutenticado(emailAutenticado);

        atualizarDadosPrincipais(usuario, request.dadosPrincipais());
        salvarPerfilFinanceiroInicial(usuario, request.perfilFinanceiro());
        salvarDependentesIniciais(usuario, request.dependentes());
        salvarObjetivosIniciais(usuario, request.objetivos());

        return new ConcluirOnboardingResponse(MENSAGEM_SUCESSO, true);
    }

    private Usuario buscarUsuarioAutenticado(String emailAutenticado) {
        if (emailAutenticado == null || emailAutenticado.isBlank()) {
            throw new EntityNotFoundException(MENSAGEM_USUARIO_NAO_ENCONTRADO);
        }
        return usuarioRepository.findByEmailDoUsuarioIgnoreCase(emailAutenticado.trim())
                .orElseThrow(() -> new EntityNotFoundException(MENSAGEM_USUARIO_NAO_ENCONTRADO));
    }

    private void atualizarDadosPrincipais(Usuario usuario, DadosPrincipaisOnboardingRequest dadosPrincipais) {
        usuario.setEstadoCivil(dadosPrincipais.estadoCivil());
        usuario.setCelular(dadosPrincipais.celular().trim());
        usuario.setUf(dadosPrincipais.uf());
        usuario.setCidade(dadosPrincipais.cidade().trim());
        usuario.setOnboardingConcluido(true);
        usuarioRepository.save(usuario);
    }

    private void salvarPerfilFinanceiroInicial(
            Usuario usuario,
            PerfilFinanceiroOnboardingRequest perfilRequest) {

        BigDecimal rendaMensal = normalizarMoeda(perfilRequest.rendaMensal());
        BigDecimal gastosFixosMensais = normalizarMoeda(perfilRequest.gastosFixosMensais());

        PerfilFinanceiro perfil = perfilFinanceiroRepository.findByUsuario_UsuarioId(usuario.getUsuarioId())
                .orElseGet(() -> {
                    PerfilFinanceiro novo = new PerfilFinanceiro();
                    novo.setUsuario(usuario);
                    novo.setPreferenciasNotificacao(PreferenciasNotificacao.padrao());
                    return novo;
                });

        perfil.setTipoRenda(perfilRequest.tipoRenda());
        perfil.setRendaMensal(rendaMensal);
        perfil.setGastosFixosMensais(gastosFixosMensais);

        boolean perfilNovo = perfil.getId() == null || perfil.getMetaEconomiaMensal() == null;
        if (perfilNovo) {
            BigDecimal metaInicial = rendaMensal.multiply(PERCENTUAL_META_INICIAL)
                    .setScale(2, RoundingMode.HALF_UP);
            perfil.setMetaEconomiaMensal(metaInicial);
            // RD02: Teto global recomendado = Renda Mensal - Meta de Economia Mensal.
            perfil.setTetoGastosGlobal(perfil.calcularTetoGlobalRecomendado());
        } else if (!perfil.validarMetaEconomia()) {
            // RD01: Se a nova renda mensal for menor que a meta anterior, ajusta a meta para não violar RD01.
            perfil.setMetaEconomiaMensal(rendaMensal);
            perfil.setTetoGastosGlobal(perfil.calcularTetoGlobalRecomendado());
        } else if (perfil.getTetoGastosGlobal() == null) {
            perfil.setTetoGastosGlobal(perfil.calcularTetoGlobalRecomendado());
        }

        perfilFinanceiroRepository.save(perfil);
    }

    private void salvarDependentesIniciais(
            Usuario usuario,
            List<DependenteOnboardingRequest> dependentesRequest) {

        if (dependentesRequest == null || dependentesRequest.isEmpty()) {
            return;
        }

        List<Dependente> entidades = new ArrayList<>(dependentesRequest.size());
        for (DependenteOnboardingRequest item : dependentesRequest) {
            validarDependente(item);

            boolean isPessoa = item.tipoDependente() == TipoDependente.PESSOA;
            Dependente dependente = new Dependente();
            dependente.setNomeDependente(item.nomeDependente().trim());
            dependente.setTipoDependente(item.tipoDependente());
            dependente.setGrauParentesco(isPessoa ? item.grauParentesco() : null);
            dependente.setGenero(isPessoa ? item.genero() : null);
            dependente.setTipoAnimal(!isPessoa ? item.tipoAnimal() : null);
            dependente.setGeneroPet(!isPessoa ? item.generoPet() : null);
            dependente.setGastosFixosMensais(normalizarMoeda(item.gastosFixosMensais()));
            dependente.setUsuario(usuario);
            entidades.add(dependente);
        }

        dependenteRepository.saveAll(entidades);
    }

    private void validarDependente(DependenteOnboardingRequest item) {
        if (item.tipoDependente() == TipoDependente.PESSOA && item.grauParentesco() == null) {
            throw new RegraNegocioException(
                    "Grau de parentesco é obrigatório para dependente do tipo pessoa.",
                    HttpStatus.UNPROCESSABLE_CONTENT);
        }
        if (item.tipoDependente() == TipoDependente.PET && item.tipoAnimal() == null) {
            throw new RegraNegocioException(
                    "Tipo de animal é obrigatório para dependente do tipo pet.",
                    HttpStatus.UNPROCESSABLE_CONTENT);
        }
    }

    private void salvarObjetivosIniciais(
            Usuario usuario,
            List<ObjetivoOnboardingRequest> objetivosRequest) {

        if (objetivosRequest == null || objetivosRequest.isEmpty()) {
            return;
        }

        long quantidadeFinais = objetivosRequest.stream()
                .filter(ObjetivoOnboardingRequest::objetivoFinal)
                .count();

        // RD08: Só pode existir um objetivo final por vez.
        if (quantidadeFinais > 1) {
            throw new RegraNegocioException(
                    "Só pode existir um objetivo final por vez.",
                    HttpStatus.UNPROCESSABLE_CONTENT);
        }

        boolean jaPossuiObjetivoFinal = objetivoRepository
                .existsByUsuario_UsuarioIdAndObjetivoFinalTrue(usuario.getUsuarioId());

        int indiceFinalEfetivo = -1;
        if (quantidadeFinais == 1) {
            for (int i = 0; i < objetivosRequest.size(); i++) {
                if (objetivosRequest.get(i).objetivoFinal()) {
                    indiceFinalEfetivo = i;
                    break;
                }
            }
            if (jaPossuiObjetivoFinal) {
                desmarcarObjetivosFinaisExistentes(usuario);
            }
        } else if (!jaPossuiObjetivoFinal) {
            indiceFinalEfetivo = 0;
        }

        BigDecimal zero = BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);
        List<Objetivo> entidades = new ArrayList<>(objetivosRequest.size());
        for (int i = 0; i < objetivosRequest.size(); i++) {
            ObjetivoOnboardingRequest item = objetivosRequest.get(i);
            Objetivo objetivo = new Objetivo();
            objetivo.setCategoriaObjetivo(item.categoriaObjetivo());
            objetivo.setValorObjetivo(normalizarMoeda(item.valorObjetivo()));
            objetivo.setValorGuardado(zero);
            objetivo.setDataLimite(item.dataLimite());
            objetivo.setMotivo(item.motivo() != null ? item.motivo().trim() : null);
            objetivo.setObjetivoFinal(i == indiceFinalEfetivo);
            objetivo.setUsuario(usuario);
            entidades.add(objetivo);
        }

        objetivoRepository.saveAll(entidades);
    }

    private void desmarcarObjetivosFinaisExistentes(Usuario usuario) {
        List<Objetivo> existentes = objetivoRepository.findByUsuario_UsuarioId(usuario.getUsuarioId());
        List<Objetivo> alterados = new ArrayList<>();
        for (Objetivo existente : existentes) {
            if (existente.isObjetivoFinal()) {
                existente.setObjetivoFinal(false);
                alterados.add(existente);
            }
        }
        if (!alterados.isEmpty()) {
            objetivoRepository.saveAll(alterados);
        }
    }

    private BigDecimal normalizarMoeda(BigDecimal valor) {
        return PerfilFinanceiroService.normalizarMoeda(valor);
    }
}
