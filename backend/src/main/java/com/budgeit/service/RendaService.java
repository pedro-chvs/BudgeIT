package com.budgeit.service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.YearMonth;
import java.time.format.DateTimeParseException;
import java.util.Comparator;
import java.util.List;
import java.util.UUID;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.budgeit.dto.perfil.PerfilFinanceiroResponse;
import com.budgeit.dto.renda.AtualizarRendaRequest;
import com.budgeit.dto.renda.CriarRendaRequest;
import com.budgeit.dto.renda.RendaResponse;
import com.budgeit.dto.renda.RendasMesResumoResponse;
import com.budgeit.entity.PerfilFinanceiro;
import com.budgeit.entity.Renda;
import com.budgeit.entity.Usuario;
import com.budgeit.enums.TipoRenda;
import com.budgeit.exception.RegraNegocioException;
import com.budgeit.repository.PerfilFinanceiroRepository;
import com.budgeit.repository.RendaRepository;

import jakarta.persistence.EntityNotFoundException;

@Service
public class RendaService {

    private static final String MENSAGEM_RENDA_NAO_ENCONTRADA = "Renda não encontrada.";
    private static final String MENSAGEM_MES_INVALIDO = "mesReferencia deve estar no formato YYYY-MM.";

    private final RendaRepository rendaRepository;
    private final PerfilFinanceiroRepository perfilFinanceiroRepository;
    private final UsuarioService usuarioService;

    public RendaService(
            RendaRepository rendaRepository,
            PerfilFinanceiroRepository perfilFinanceiroRepository,
            UsuarioService usuarioService) {
        this.rendaRepository = rendaRepository;
        this.perfilFinanceiroRepository = perfilFinanceiroRepository;
        this.usuarioService = usuarioService;
    }

    @Transactional(readOnly = true)
    public List<RendaResponse> listar(String mesReferencia, TipoRenda tipoRenda) {
        Usuario usuario = usuarioService.obterUsuarioAutenticado();
        UUID usuarioId = usuario.getUsuarioId();

        List<Renda> rendas;
        if (mesReferencia != null && !mesReferencia.isBlank()) {
            YearMonth mes = parseMesReferencia(mesReferencia);
            rendas = rendaRepository.findAllByUsuarioUsuarioIdAndDataRendaBetween(
                    usuarioId, mes.atDay(1), mes.atEndOfMonth());
        } else {
            rendas = rendaRepository.findAllByUsuarioUsuarioId(usuarioId);
        }

        return rendas.stream()
                .filter(renda -> tipoRenda == null || renda.getTipoRenda() == tipoRenda)
                .sorted(ordenacaoPadrao())
                .map(this::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public RendasMesResumoResponse obterResumoMensal(String mesReferencia) {
        Usuario usuario = usuarioService.obterUsuarioAutenticado();
        UUID usuarioId = usuario.getUsuarioId();
        YearMonth mes = resolverMesReferenciaOuAtual(mesReferencia);

        PerfilFinanceiro perfil = perfilFinanceiroRepository.findByUsuario_UsuarioId(usuarioId)
                .orElse(null);

        List<Renda> rendasDoMes = rendaRepository.findAllByUsuarioUsuarioIdAndDataRendaBetween(
                usuarioId, mes.atDay(1), mes.atEndOfMonth());

        List<RendaResponse> rendasOrdenadas = rendasDoMes.stream()
                .sorted(ordenacaoPadrao())
                .map(this::toResponse)
                .toList();

        BigDecimal totalLancado = somarValores(rendasDoMes);
        BigDecimal rendaTotalDoMes = calcularRendaTotalDoMes(totalLancado, perfil);

        return new RendasMesResumoResponse(
                mes.toString(),
                toPerfilResponse(perfil),
                rendasOrdenadas,
                totalLancado,
                rendaTotalDoMes);
    }

    @Transactional(readOnly = true)
    public RendaResponse buscarPorId(UUID idRenda) {
        Usuario usuario = usuarioService.obterUsuarioAutenticado();
        Renda renda = buscarEntidadeDoUsuarioOuFalhar(idRenda, usuario.getUsuarioId());
        return toResponse(renda);
    }

    @Transactional
    public RendaResponse criar(CriarRendaRequest request) {
        Usuario usuario = usuarioService.obterUsuarioAutenticado();

        Renda renda = new Renda(
                null,
                request.descricaoRenda().trim(),
                normalizarMoeda(request.valorRenda()),
                request.dataRenda(),
                request.tipoRenda(),
                usuario);

        Renda salva = rendaRepository.save(renda);
        return toResponse(salva);
    }

    @Transactional
    public RendaResponse atualizar(UUID idRenda, AtualizarRendaRequest request) {
        Usuario usuario = usuarioService.obterUsuarioAutenticado();
        Renda renda = buscarEntidadeDoUsuarioOuFalhar(idRenda, usuario.getUsuarioId());

        renda.setDescricaoRenda(request.descricaoRenda().trim());
        renda.setValorRenda(normalizarMoeda(request.valorRenda()));
        renda.setDataRenda(request.dataRenda());
        renda.setTipoRenda(request.tipoRenda());

        Renda atualizada = rendaRepository.save(renda);
        return toResponse(atualizada);
    }

    @Transactional
    public void excluir(UUID idRenda) {
        Usuario usuario = usuarioService.obterUsuarioAutenticado();
        Renda renda = buscarEntidadeDoUsuarioOuFalhar(idRenda, usuario.getUsuarioId());
        rendaRepository.delete(renda);
    }

    @Transactional(readOnly = true)
    public List<Renda> listarEntidadesNoPeriodo(UUID usuarioId, LocalDate inicio, LocalDate fim) {
        return rendaRepository.findAllByUsuarioUsuarioIdAndDataRendaBetween(usuarioId, inicio, fim);
    }

    /**
     * RD04: Para renda fixa, a renda do mês é a renda mensal do perfil somada às rendas lançadas no mês.
     * Para renda variável, é apenas a soma das rendas lançadas no mês.
     */
    public BigDecimal calcularRendaTotalDoMes(BigDecimal totalLancadoNoMes, PerfilFinanceiro perfil) {
        BigDecimal lancado = normalizarMoeda(totalLancadoNoMes);
        if (perfil != null && perfil.getTipoRenda() == TipoRenda.FIXA) {
            return normalizarMoeda(perfil.getRendaMensal()).add(lancado).setScale(2, RoundingMode.HALF_UP);
        }
        return lancado;
    }

    public static YearMonth resolverMesReferenciaOuAtual(String mesReferencia) {
        if (mesReferencia == null || mesReferencia.isBlank()) {
            return YearMonth.now();
        }
        return parseMesReferencia(mesReferencia);
    }

    public static YearMonth parseMesReferencia(String mesReferencia) {
        try {
            return YearMonth.parse(mesReferencia.trim());
        } catch (DateTimeParseException ex) {
            throw new RegraNegocioException(MENSAGEM_MES_INVALIDO, HttpStatus.BAD_REQUEST);
        }
    }

    private Renda buscarEntidadeDoUsuarioOuFalhar(UUID idRenda, UUID usuarioId) {
        return rendaRepository.findByIdRendaAndUsuarioUsuarioId(idRenda, usuarioId)
                .orElseThrow(() -> new EntityNotFoundException(MENSAGEM_RENDA_NAO_ENCONTRADA));
    }

    private BigDecimal somarValores(List<Renda> rendas) {
        return rendas.stream()
                .map(Renda::getValorRenda)
                .reduce(BigDecimal.ZERO, BigDecimal::add)
                .setScale(2, RoundingMode.HALF_UP);
    }

    private Comparator<Renda> ordenacaoPadrao() {
        return Comparator.comparing(Renda::getDataRenda, Comparator.reverseOrder())
                .thenComparing(Renda::getDescricaoRenda, String.CASE_INSENSITIVE_ORDER);
    }

    private BigDecimal normalizarMoeda(BigDecimal valor) {
        return PerfilFinanceiroService.normalizarMoeda(valor);
    }

    private RendaResponse toResponse(Renda renda) {
        return new RendaResponse(
                renda.getIdRenda(),
                renda.getDescricaoRenda(),
                normalizarMoeda(renda.getValorRenda()),
                renda.getDataRenda(),
                renda.getTipoRenda());
    }

    private PerfilFinanceiroResponse toPerfilResponse(PerfilFinanceiro perfil) {
        if (perfil == null) {
            return null;
        }
        return new PerfilFinanceiroResponse(
                perfil.getId(),
                perfil.getTipoRenda(),
                normalizarMoeda(perfil.getRendaMensal()),
                normalizarMoeda(perfil.getGastosFixosMensais()),
                normalizarMoeda(perfil.getMetaEconomiaMensal()),
                normalizarMoeda(perfil.getTetoGastosGlobal()));
    }
}