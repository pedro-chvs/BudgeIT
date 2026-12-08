package com.budgeit.service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDateTime;
import java.time.YearMonth;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.budgeit.dto.objetivo.AporteObjetivoRequest;
import com.budgeit.dto.objetivo.AporteObjetivoResponse;
import com.budgeit.dto.objetivo.AtualizarObjetivoRequest;
import com.budgeit.dto.objetivo.CriarObjetivoRequest;
import com.budgeit.dto.objetivo.ObjetivoResponse;
import com.budgeit.dto.objetivo.ResumoPoupancaObjetivosResponse;
import com.budgeit.entity.AporteObjetivo;
import com.budgeit.entity.Despesa;
import com.budgeit.entity.Objetivo;
import com.budgeit.entity.PerfilFinanceiro;
import com.budgeit.entity.Renda;
import com.budgeit.entity.Usuario;
import com.budgeit.exception.RegraNegocioException;
import com.budgeit.repository.AporteObjetivoRepository;
import com.budgeit.repository.DespesaRepository;
import com.budgeit.repository.ObjetivoRepository;
import com.budgeit.repository.PerfilFinanceiroRepository;
import com.budgeit.repository.RendaRepository;

import jakarta.persistence.EntityNotFoundException;

@Service
public class ObjetivoService {

    private static final String MENSAGEM_OBJETIVO_NAO_ENCONTRADO = "Objetivo não encontrado.";
    private static final String MENSAGEM_SEM_POUPADO_LIVRE =
            "Não há poupado livre disponível para adicionar aos objetivos.";
    private static final String MENSAGEM_APORTE_ACIMA_POUPADO_LIVRE =
            "O valor do aporte não pode ultrapassar o poupado livre disponível.";

    private final ObjetivoRepository objetivoRepository;
    private final AporteObjetivoRepository aporteObjetivoRepository;
    private final PerfilFinanceiroRepository perfilFinanceiroRepository;
    private final RendaRepository rendaRepository;
    private final DespesaRepository despesaRepository;
    private final RendaService rendaService;
    private final UsuarioService usuarioService;

    public ObjetivoService(
            ObjetivoRepository objetivoRepository,
            AporteObjetivoRepository aporteObjetivoRepository,
            PerfilFinanceiroRepository perfilFinanceiroRepository,
            RendaRepository rendaRepository,
            DespesaRepository despesaRepository,
            RendaService rendaService,
            UsuarioService usuarioService) {
        this.objetivoRepository = objetivoRepository;
        this.aporteObjetivoRepository = aporteObjetivoRepository;
        this.perfilFinanceiroRepository = perfilFinanceiroRepository;
        this.rendaRepository = rendaRepository;
        this.despesaRepository = despesaRepository;
        this.rendaService = rendaService;
        this.usuarioService = usuarioService;
    }

    @Transactional(readOnly = true)
    public List<ObjetivoResponse> listarDoUsuarioAutenticado() {
        Usuario usuario = usuarioService.obterUsuarioAutenticado();
        return objetivoRepository.findAllByUsuarioUsuarioId(usuario.getUsuarioId())
                .stream()
                .sorted(ordenacaoObjetivos())
                .map(this::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public ResumoPoupancaObjetivosResponse obterResumoPoupanca() {
        Usuario usuario = usuarioService.obterUsuarioAutenticado();
        return calcularResumoPoupanca(usuario);
    }

    @Transactional(readOnly = true)
    public ObjetivoResponse buscarPorId(UUID idObjetivo) {
        Usuario usuario = usuarioService.obterUsuarioAutenticado();
        Objetivo objetivo = buscarEntidadeDoUsuarioOuFalhar(idObjetivo, usuario.getUsuarioId());
        return toResponse(objetivo);
    }

    @Transactional
    public ObjetivoResponse criar(CriarObjetivoRequest request) {
        Usuario usuario = usuarioService.obterUsuarioAutenticado();
        UUID usuarioId = usuario.getUsuarioId();

        boolean primeiroObjetivo = objetivoRepository.countByUsuarioUsuarioId(usuarioId) == 0;
        boolean definirComoFinal = primeiroObjetivo || request.objetivoFinal();

        // RD08: Só pode existir um objetivo final por vez.
        if (definirComoFinal && !primeiroObjetivo) {
            desmarcarObjetivosFinais(usuarioId, null);
        }

        Objetivo objetivo = new Objetivo(
                null,
                request.categoriaObjetivo(),
                normalizarMoeda(request.valorObjetivo()),
                zero(),
                request.dataLimite(),
                request.motivo().trim(),
                definirComoFinal,
                usuario);

        Objetivo salvo = objetivoRepository.save(objetivo);
        return toResponse(salvo);
    }

    @Transactional
    public ObjetivoResponse atualizar(UUID idObjetivo, AtualizarObjetivoRequest request) {
        Usuario usuario = usuarioService.obterUsuarioAutenticado();
        UUID usuarioId = usuario.getUsuarioId();
        Objetivo objetivo = buscarEntidadeDoUsuarioOuFalhar(idObjetivo, usuarioId);

        if (request.objetivoFinal() && !objetivo.isObjetivoFinal()) {
            desmarcarObjetivosFinais(usuarioId, idObjetivo);
        }

        objetivo.setCategoriaObjetivo(request.categoriaObjetivo());
        objetivo.setValorObjetivo(normalizarMoeda(request.valorObjetivo()));
        objetivo.setDataLimite(request.dataLimite());
        objetivo.setMotivo(request.motivo().trim());
        objetivo.setObjetivoFinal(request.objetivoFinal());

        Objetivo atualizado = objetivoRepository.save(objetivo);
        return toResponse(atualizado);
    }

    @Transactional
    public ObjetivoResponse definirComoObjetivoFinal(UUID idObjetivo) {
        Usuario usuario = usuarioService.obterUsuarioAutenticado();
        UUID usuarioId = usuario.getUsuarioId();
        Objetivo objetivo = buscarEntidadeDoUsuarioOuFalhar(idObjetivo, usuarioId);

        // RD08: Garante unicidade do objetivo final do usuário.
        desmarcarObjetivosFinais(usuarioId, idObjetivo);

        if (!objetivo.isObjetivoFinal()) {
            objetivo.setObjetivoFinal(true);
            objetivo = objetivoRepository.save(objetivo);
        }

        return toResponse(objetivo);
    }

    @Transactional
    public ObjetivoResponse adicionarAporte(UUID idObjetivo, AporteObjetivoRequest request) {
        Usuario usuario = usuarioService.obterUsuarioAutenticado();
        UUID usuarioId = usuario.getUsuarioId();
        Objetivo objetivo = buscarEntidadeDoUsuarioOuFalhar(idObjetivo, usuarioId);

        BigDecimal valorAporte = normalizarMoeda(request.valor());
        ResumoPoupancaObjetivosResponse resumo = calcularResumoPoupanca(usuario);

        // RF21 / RD07: O aporte não pode ultrapassar o poupado livre disponível.
        if (!resumo.possuiPoupadoLivre()) {
            throw new RegraNegocioException(MENSAGEM_SEM_POUPADO_LIVRE, HttpStatus.UNPROCESSABLE_CONTENT);
        }
        if (valorAporte.compareTo(resumo.poupadoLivre()) > 0) {
            throw new RegraNegocioException(MENSAGEM_APORTE_ACIMA_POUPADO_LIVRE, HttpStatus.UNPROCESSABLE_CONTENT);
        }

        objetivo.adicionarValorGuardado(valorAporte);
        Objetivo salvo = objetivoRepository.save(objetivo);

        AporteObjetivo aporte = new AporteObjetivo(
                null,
                valorAporte,
                salvo.getValorGuardado(),
                LocalDateTime.now(),
                salvo,
                usuario);
        aporteObjetivoRepository.save(aporte);

        return toResponse(salvo);
    }

    @Transactional(readOnly = true)
    public List<AporteObjetivoResponse> listarHistoricoAportes(UUID idObjetivo) {
        Usuario usuario = usuarioService.obterUsuarioAutenticado();
        UUID usuarioId = usuario.getUsuarioId();
        buscarEntidadeDoUsuarioOuFalhar(idObjetivo, usuarioId);

        return aporteObjetivoRepository
                .findAllByObjetivoIdObjetivoAndUsuarioUsuarioIdOrderByDataAporteDesc(idObjetivo, usuarioId)
                .stream()
                .map(this::toAporteResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<AporteObjetivoResponse> listarTodosAportesDoUsuario() {
        Usuario usuario = usuarioService.obterUsuarioAutenticado();
        return aporteObjetivoRepository
                .findAllByUsuarioUsuarioIdOrderByDataAporteDesc(usuario.getUsuarioId())
                .stream()
                .map(this::toAporteResponse)
                .toList();
    }

    @Transactional
    public void excluir(UUID idObjetivo) {
        Usuario usuario = usuarioService.obterUsuarioAutenticado();
        UUID usuarioId = usuario.getUsuarioId();
        Objetivo objetivo = buscarEntidadeDoUsuarioOuFalhar(idObjetivo, usuarioId);

        // RF21: Ao remover o objetivo, seu valor guardado deixa de estar alocado e volta ao poupado livre.
        aporteObjetivoRepository.deleteAllByObjetivoIdObjetivoAndUsuarioUsuarioId(idObjetivo, usuarioId);
        objetivoRepository.delete(objetivo);
    }

    public ResumoPoupancaObjetivosResponse calcularResumoPoupanca(Usuario usuario) {
        UUID usuarioId = usuario.getUsuarioId();
        BigDecimal totalPoupado = calcularTotalPoupadoAcumulado(usuario);

        BigDecimal totalDistribuido = objetivoRepository.findAllByUsuarioUsuarioId(usuarioId)
                .stream()
                .map(Objetivo::getValorGuardado)
                .map(this::normalizarMoeda)
                .reduce(BigDecimal.ZERO, BigDecimal::add)
                .setScale(2, RoundingMode.HALF_UP);

        BigDecimal diferenca = totalPoupado.subtract(totalDistribuido);
        BigDecimal poupadoLivre = diferenca.compareTo(BigDecimal.ZERO) > 0
                ? normalizarMoeda(diferenca)
                : zero();

        boolean totalPoupadoNegativo = totalPoupado.compareTo(BigDecimal.ZERO) < 0;
        boolean possuiPoupadoLivre = poupadoLivre.compareTo(BigDecimal.ZERO) > 0;

        return new ResumoPoupancaObjetivosResponse(
                totalPoupado,
                totalDistribuido,
                poupadoLivre,
                totalPoupadoNegativo,
                possuiPoupadoLivre);
    }

    /**
     * Glossário / RD04 / RD05:
     * Total poupado = soma de (Renda do mês - Despesas do mês) desde o mês inicial até o mês atual.
     */
    private BigDecimal calcularTotalPoupadoAcumulado(Usuario usuario) {
        UUID usuarioId = usuario.getUsuarioId();
        PerfilFinanceiro perfil = perfilFinanceiroRepository.findByUsuario_UsuarioId(usuarioId)
                .orElse(null);

        List<Renda> rendas = rendaRepository.findAllByUsuarioUsuarioId(usuarioId);
        List<Despesa> despesas = despesaRepository.findAllByUsuarioUsuarioId(usuarioId);

        Map<YearMonth, BigDecimal> rendasPorMes = new HashMap<>();
        for (Renda renda : rendas) {
            if (renda.getDataRenda() == null) {
                continue;
            }
            YearMonth mes = YearMonth.from(renda.getDataRenda());
            rendasPorMes.merge(mes, normalizarMoeda(renda.getValorRenda()), BigDecimal::add);
        }

        Map<YearMonth, BigDecimal> despesasPorMes = new HashMap<>();
        for (Despesa despesa : despesas) {
            if (despesa.getDataDaDespesa() == null) {
                continue;
            }
            YearMonth mes = YearMonth.from(despesa.getDataDaDespesa());
            despesasPorMes.merge(mes, normalizarMoeda(despesa.getValorDaDespesa()), BigDecimal::add);
        }

        YearMonth mesAtual = YearMonth.now();
        YearMonth mesInicial = resolverMesInicial(usuario, rendasPorMes, despesasPorMes, mesAtual);

        BigDecimal totalPoupado = BigDecimal.ZERO;
        YearMonth cursor = mesInicial;
        while (!cursor.isAfter(mesAtual)) {
            BigDecimal lancadoNoMes = rendasPorMes.getOrDefault(cursor, BigDecimal.ZERO);
            BigDecimal rendaDoMes = rendaService.calcularRendaTotalDoMes(lancadoNoMes, perfil);
            BigDecimal despesaDoMes = despesasPorMes.getOrDefault(cursor, BigDecimal.ZERO);
            totalPoupado = totalPoupado.add(rendaDoMes.subtract(despesaDoMes));
            cursor = cursor.plusMonths(1);
        }

        return normalizarMoeda(totalPoupado);
    }

    private YearMonth resolverMesInicial(
            Usuario usuario,
            Map<YearMonth, BigDecimal> rendasPorMes,
            Map<YearMonth, BigDecimal> despesasPorMes,
            YearMonth mesAtual) {

        YearMonth inicio = usuario.getDataCriacao() != null
                ? YearMonth.from(usuario.getDataCriacao())
                : mesAtual;

        for (YearMonth mes : rendasPorMes.keySet()) {
            if (mes.isBefore(inicio)) {
                inicio = mes;
            }
        }
        for (YearMonth mes : despesasPorMes.keySet()) {
            if (mes.isBefore(inicio)) {
                inicio = mes;
            }
        }

        return inicio.isAfter(mesAtual) ? mesAtual : inicio;
    }

    private void desmarcarObjetivosFinais(UUID usuarioId, UUID idPreservado) {
        List<Objetivo> existentes = objetivoRepository.findAllByUsuarioUsuarioId(usuarioId);
        List<Objetivo> alterados = new ArrayList<>();

        for (Objetivo item : existentes) {
            boolean mesmoObjetivo = idPreservado != null && idPreservado.equals(item.getIdObjetivo());
            if (!mesmoObjetivo && item.isObjetivoFinal()) {
                item.setObjetivoFinal(false);
                alterados.add(item);
            }
        }

        if (!alterados.isEmpty()) {
            objetivoRepository.saveAll(alterados);
        }
    }

    private Objetivo buscarEntidadeDoUsuarioOuFalhar(UUID idObjetivo, UUID usuarioId) {
        return objetivoRepository.findByIdObjetivoAndUsuarioUsuarioId(idObjetivo, usuarioId)
                .orElseThrow(() -> new EntityNotFoundException(MENSAGEM_OBJETIVO_NAO_ENCONTRADO));
    }

    private Comparator<Objetivo> ordenacaoObjetivos() {
        return Comparator.comparing(Objetivo::isObjetivoFinal).reversed()
                .thenComparing(Objetivo::getDataLimite, Comparator.nullsLast(Comparator.naturalOrder()))
                .thenComparing(obj -> obj.getCategoriaObjetivo().name());
    }

    private BigDecimal normalizarMoeda(BigDecimal valor) {
        return PerfilFinanceiroService.normalizarMoeda(valor);
    }

    private BigDecimal zero() {
        return BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);
    }

    private ObjetivoResponse toResponse(Objetivo objetivo) {
        return new ObjetivoResponse(
                objetivo.getIdObjetivo(),
                objetivo.getCategoriaObjetivo(),
                normalizarMoeda(objetivo.getValorObjetivo()),
                normalizarMoeda(objetivo.getValorGuardado()),
                objetivo.getDataLimite(),
                objetivo.getMotivo(),
                objetivo.isObjetivoFinal());
    }

    private AporteObjetivoResponse toAporteResponse(AporteObjetivo aporte) {
        return new AporteObjetivoResponse(
                aporte.getIdAporte(),
                aporte.getObjetivo().getIdObjetivo(),
                normalizarMoeda(aporte.getValorAporte()),
                aporte.getDataAporte(),
                normalizarMoeda(aporte.getValorGuardadoAposAporte()));
    }
}