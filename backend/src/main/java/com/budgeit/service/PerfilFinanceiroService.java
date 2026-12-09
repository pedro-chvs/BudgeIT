package com.budgeit.service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.UUID;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.budgeit.dto.perfil.AtualizarPerfilFinanceiroRequest;
import com.budgeit.dto.perfil.PerfilFinanceiroResponse;
import com.budgeit.dto.perfil.PreferenciasNotificacaoRequest;
import com.budgeit.dto.perfil.PreferenciasNotificacaoResponse;
import com.budgeit.entity.PerfilFinanceiro;
import com.budgeit.entity.PreferenciasNotificacao;
import com.budgeit.exception.RegraNegocioException;
import com.budgeit.repository.PerfilFinanceiroRepository;

import jakarta.persistence.EntityNotFoundException;

@Service
public class PerfilFinanceiroService {

    private static final String MENSAGEM_PERFIL_NAO_ENCONTRADO = "Perfil financeiro não encontrado para o usuário autenticado.";
    private static final String MENSAGEM_META_MAIOR_QUE_RENDA = "A meta de economia mensal não pode ser maior que a renda mensal.";

    private final PerfilFinanceiroRepository repository;

    public PerfilFinanceiroService(PerfilFinanceiroRepository repository) {
        this.repository = repository;
    }

    @Transactional(readOnly = true)
    public PerfilFinanceiroResponse obterPerfilAutenticado(String emailAutenticado) {
        PerfilFinanceiro perfil = buscarPorEmailOuFalhar(emailAutenticado);
        return converterParaResponse(perfil);
    }

    @Transactional
    public PerfilFinanceiroResponse atualizarPerfilAutenticado(
            String emailAutenticado,
            AtualizarPerfilFinanceiroRequest request) {

        PerfilFinanceiro perfil = buscarPorEmailOuFalhar(emailAutenticado);

        BigDecimal rendaEfetiva = request.rendaMensal() != null
                ? normalizarMoeda(request.rendaMensal())
                : normalizarMoeda(perfil.getRendaMensal());
        BigDecimal gastosFixosEfetivos = request.gastosFixosMensais() != null
                ? normalizarMoeda(request.gastosFixosMensais())
                : normalizarMoeda(perfil.getGastosFixosMensais());
        BigDecimal metaNormalizada = normalizarMoeda(request.metaEconomiaMensal());
        BigDecimal tetoNormalizado = normalizarMoeda(request.tetoGastosGlobal());

        // RD01: A meta de economia mensal não pode superar a renda mensal cadastrada no perfil.
        if (metaNormalizada.compareTo(rendaEfetiva) > 0) {
            throw new RegraNegocioException(MENSAGEM_META_MAIOR_QUE_RENDA, HttpStatus.UNPROCESSABLE_CONTENT);
        }

        perfil.setTipoRenda(request.tipoRenda());
        perfil.setRendaMensal(rendaEfetiva);
        perfil.setGastosFixosMensais(gastosFixosEfetivos);
        perfil.setMetaEconomiaMensal(metaNormalizada);
        // RD02: O teto global recomendado é Renda Mensal - Meta de Economia, mas o usuário pode editá-lo.
        perfil.setTetoGastosGlobal(tetoNormalizado);

        PerfilFinanceiro salvo = repository.save(perfil);
        return converterParaResponse(salvo);
    }

    @Transactional(readOnly = true)
    public PreferenciasNotificacaoResponse obterPreferenciasAutenticado(String emailAutenticado) {
        PerfilFinanceiro perfil = buscarPorEmailOuFalhar(emailAutenticado);
        return converterPreferenciasParaResponse(perfil.getPreferenciasNotificacao());
    }

    @Transactional
    public PreferenciasNotificacaoResponse atualizarPreferenciasAutenticado(
            String emailAutenticado,
            PreferenciasNotificacaoRequest request) {

        PerfilFinanceiro perfil = buscarPorEmailOuFalhar(emailAutenticado);
        PreferenciasNotificacao preferencias = perfil.getPreferenciasNotificacao();

        preferencias.setAlertaTeto80(Boolean.TRUE.equals(request.alertaTeto80()));
        preferencias.setAlertaTeto90(Boolean.TRUE.equals(request.alertaTeto90()));
        preferencias.setAlertaTeto100(Boolean.TRUE.equals(request.alertaTeto100()));
        preferencias.setNotificacaoExcessoTeto(Boolean.TRUE.equals(request.notificacaoExcessoTeto()));
        preferencias.setAlertaLimiteCategoria(Boolean.TRUE.equals(request.alertaLimiteCategoria()));

        perfil.setPreferenciasNotificacao(preferencias);
        PerfilFinanceiro salvo = repository.save(perfil);
        return converterPreferenciasParaResponse(salvo.getPreferenciasNotificacao());
    }

    @Transactional(readOnly = true)
    public PerfilFinanceiro findById(UUID id) {
        return repository.findById(id)
                .orElseThrow(() -> new EntityNotFoundException("Perfil financeiro não encontrado."));
    }

    public static BigDecimal normalizarMoeda(BigDecimal valor) {
        if (valor == null) {
            return BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);
        }
        return valor.setScale(2, RoundingMode.HALF_UP);
    }

    private PerfilFinanceiro buscarPorEmailOuFalhar(String emailAutenticado) {
        if (emailAutenticado == null || emailAutenticado.isBlank()) {
            throw new EntityNotFoundException(MENSAGEM_PERFIL_NAO_ENCONTRADO);
        }
        return repository.findByUsuario_EmailDoUsuarioIgnoreCase(emailAutenticado.trim())
                .orElseThrow(() -> new EntityNotFoundException(MENSAGEM_PERFIL_NAO_ENCONTRADO));
    }

    private PerfilFinanceiroResponse converterParaResponse(PerfilFinanceiro perfil) {
        return new PerfilFinanceiroResponse(
                perfil.getId(),
                perfil.getTipoRenda(),
                normalizarMoeda(perfil.getRendaMensal()),
                normalizarMoeda(perfil.getGastosFixosMensais()),
                normalizarMoeda(perfil.getMetaEconomiaMensal()),
                normalizarMoeda(perfil.getTetoGastosGlobal()));
    }

    private PreferenciasNotificacaoResponse converterPreferenciasParaResponse(PreferenciasNotificacao preferencias) {
        return new PreferenciasNotificacaoResponse(
                preferencias.isAlertaTeto80(),
                preferencias.isAlertaTeto90(),
                preferencias.isAlertaTeto100(),
                preferencias.isNotificacaoExcessoTeto(),
                preferencias.isAlertaLimiteCategoria());
    }
}
