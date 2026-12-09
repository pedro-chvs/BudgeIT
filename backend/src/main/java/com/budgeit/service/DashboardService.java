package com.budgeit.service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDateTime;
import java.time.YearMonth;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.budgeit.dto.dashboard.CategoriaResumoDashboardResponse;
import com.budgeit.dto.dashboard.DashboardResumoResponse;
import com.budgeit.dto.dashboard.ResumoMensalResponse;
import com.budgeit.dto.perfil.PerfilFinanceiroResponse;
import com.budgeit.entity.Categoria;
import com.budgeit.entity.Dependente;
import com.budgeit.entity.Despesa;
import com.budgeit.entity.PerfilFinanceiro;
import com.budgeit.entity.Renda;
import com.budgeit.entity.ResumoMensal;
import com.budgeit.entity.Usuario;
import com.budgeit.enums.TipoRenda;
import com.budgeit.repository.DependenteRepository;
import com.budgeit.repository.DespesaRepository;
import com.budgeit.repository.PerfilFinanceiroRepository;
import com.budgeit.repository.RendaRepository;
import com.budgeit.repository.ResumoMensalRepository;

@Service
public class DashboardService {

    private final UsuarioService usuarioService;
    private final CategoriaService categoriaService;
    private final RendaService rendaService;
    private final PerfilFinanceiroRepository perfilFinanceiroRepository;
    private final DependenteRepository dependenteRepository;
    private final RendaRepository rendaRepository;
    private final DespesaRepository despesaRepository;
    private final ResumoMensalRepository resumoMensalRepository;

    public DashboardService(
            UsuarioService usuarioService,
            CategoriaService categoriaService,
            RendaService rendaService,
            PerfilFinanceiroRepository perfilFinanceiroRepository,
            DependenteRepository dependenteRepository,
            RendaRepository rendaRepository,
            DespesaRepository despesaRepository,
            ResumoMensalRepository resumoMensalRepository) {
        this.usuarioService = usuarioService;
        this.categoriaService = categoriaService;
        this.rendaService = rendaService;
        this.perfilFinanceiroRepository = perfilFinanceiroRepository;
        this.dependenteRepository = dependenteRepository;
        this.rendaRepository = rendaRepository;
        this.despesaRepository = despesaRepository;
        this.resumoMensalRepository = resumoMensalRepository;
    }

    @Transactional
    public List<ResumoMensalResponse> listarResumosMensais() {
        Usuario usuario = usuarioService.obterUsuarioAutenticado();
        YearMonth mesAtualSistema = YearMonth.now();
        ResumosConsolidados consolidados = carregarResumosConsolidados(usuario, mesAtualSistema);

        List<ResumoMensalResponse> resultado = new ArrayList<>(consolidados.historicoResumos());
        String chaveMesAtual = mesAtualSistema.toString();
        boolean mesAtualJaNoHistorico = resultado.stream()
                .anyMatch(item -> chaveMesAtual.equals(item.mesReferencia()));

        if (!mesAtualJaNoHistorico) {
            resultado.add(new ResumoMensalResponse(
                    null,
                    chaveMesAtual,
                    consolidados.calculoMesAtual().rendaTotal(),
                    consolidados.calculoMesAtual().totalDespesas(),
                    consolidados.calculoMesAtual().totalGastosFixos(),
                    consolidados.calculoMesAtual().valorPoupado(),
                    consolidados.calculoMesAtual().totalEssenciais(),
                    consolidados.calculoMesAtual().totalNaoEssenciais()));
        }

        return resultado;
    }

    @Transactional
    public DashboardResumoResponse obterResumo(String mesReferencia) {
        Usuario usuario = usuarioService.obterUsuarioAutenticado();
        YearMonth mesAtualSistema = YearMonth.now();
        YearMonth mesConsultado = RendaService.resolverMesReferenciaOuAtual(mesReferencia);

        List<Categoria> categorias = categoriaService.garantirCategoriasPadrao(usuario);
        ResumosConsolidados consolidados = carregarResumosConsolidados(usuario, mesAtualSistema);

        // Calcula resumo do mes consultado (usa o persistido se ja estiver encerrado; senao calcula em tempo real)
        ResumoMensalResponse resumoAtual;
        ResumoMensal encerradoConsultado = consolidados.resumosPersistidosPorMes().get(mesConsultado.toString());
        if (encerradoConsultado != null) {
            resumoAtual = toResumoResponse(encerradoConsultado);
        } else if (mesConsultado.equals(mesAtualSistema)) {
            CalculoMes calculoAtual = consolidados.calculoMesAtual();
            resumoAtual = new ResumoMensalResponse(
                    null,
                    mesConsultado.toString(),
                    calculoAtual.rendaTotal(),
                    calculoAtual.totalDespesas(),
                    calculoAtual.totalGastosFixos(),
                    calculoAtual.valorPoupado(),
                    calculoAtual.totalEssenciais(),
                    calculoAtual.totalNaoEssenciais());
        } else {
            CalculoMes calculoConsultado = calcularTotaisDoMes(
                    mesConsultado,
                    consolidados.perfil(),
                    consolidados.gastosFixosInformativos(),
                    consolidados.rendasPorMes(),
                    consolidados.despesasPorMes());
            resumoAtual = new ResumoMensalResponse(
                    null,
                    mesConsultado.toString(),
                    calculoConsultado.rendaTotal(),
                    calculoConsultado.totalDespesas(),
                    calculoConsultado.totalGastosFixos(),
                    calculoConsultado.valorPoupado(),
                    calculoConsultado.totalEssenciais(),
                    calculoConsultado.totalNaoEssenciais());
        }

        // RD05: Total poupado acumulado = soma de todos os meses encerrados + poupado em andamento do mes atual
        BigDecimal totalPoupadoEncerrados = consolidados.historicoOrdenado().stream()
                .filter(resumo -> !resumo.getMesReferencia().equals(mesAtualSistema.toString()))
                .map(ResumoMensal::getValorPoupado)
                .map(this::normalizarMoeda)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        BigDecimal totalPoupadoAcumulado = normalizarMoeda(
                totalPoupadoEncerrados.add(consolidados.calculoMesAtual().valorPoupado()));

        // RF08 / RD05: Saldo do mes consultado = Renda do mes - Despesas do mes
        BigDecimal saldoMesAtual = resumoAtual.valorPoupado();

        List<CategoriaResumoDashboardResponse> categoriasResumo = montarCategoriasResumo(
                categorias,
                consolidados.despesasPorMes().getOrDefault(mesConsultado, List.of()));

        return new DashboardResumoResponse(
                toPerfilResponseSeguro(consolidados.perfil()),
                resumoAtual,
                consolidados.historicoResumos(),
                consolidados.mesesEncerradosNoAcesso(),
                totalPoupadoAcumulado,
                saldoMesAtual,
                categoriasResumo);
    }

    private ResumosConsolidados carregarResumosConsolidados(Usuario usuario, YearMonth mesAtualSistema) {
        UUID usuarioId = usuario.getUsuarioId();

        PerfilFinanceiro perfil = perfilFinanceiroRepository.findByUsuario_UsuarioId(usuarioId)
                .orElse(null);
        List<Dependente> dependentes = dependenteRepository.findAllByUsuarioUsuarioId(usuarioId);
        List<Renda> todasRendas = rendaRepository.findAllByUsuarioUsuarioId(usuarioId);
        List<Despesa> todasDespesas = despesaRepository.findAllByUsuarioUsuarioId(usuarioId);

        BigDecimal gastosFixosInformativos = calcularGastosFixosInformativos(perfil, dependentes);

        Map<YearMonth, BigDecimal> rendasPorMes = agruparRendasPorMes(todasRendas);
        Map<YearMonth, List<Despesa>> despesasPorMes = agruparDespesasPorMes(todasDespesas);

        YearMonth mesInicial = resolverMesInicial(usuario, rendasPorMes, despesasPorMes, mesAtualSistema);

        // RF22: Encerra automaticamente meses anteriores pendentes e recalcula resumos ja encerrados
        Map<String, ResumoMensal> resumosPersistidosPorMes = carregarResumosPersistidos(usuarioId);
        List<String> mesesEncerradosNoAcesso = new ArrayList<>();
        List<ResumoMensal> paraSalvar = new ArrayList<>();

        YearMonth cursor = mesInicial;
        while (cursor.isBefore(mesAtualSistema)) {
            String chaveMes = cursor.toString();
            CalculoMes calculo = calcularTotaisDoMes(
                    cursor,
                    perfil,
                    gastosFixosInformativos,
                    rendasPorMes,
                    despesasPorMes);

            ResumoMensal existente = resumosPersistidosPorMes.get(chaveMes);
            if (existente == null) {
                ResumoMensal novo = new ResumoMensal(
                        null,
                        chaveMes,
                        calculo.rendaTotal(),
                        calculo.totalDespesas(),
                        calculo.totalGastosFixos(),
                        calculo.valorPoupado(),
                        calculo.totalEssenciais(),
                        calculo.totalNaoEssenciais(),
                        LocalDateTime.now(),
                        usuario);
                paraSalvar.add(novo);
                mesesEncerradosNoAcesso.add(chaveMes);
            } else if (existente.atualizarTotais(
                    calculo.rendaTotal(),
                    calculo.totalDespesas(),
                    calculo.totalGastosFixos(),
                    calculo.valorPoupado(),
                    calculo.totalEssenciais(),
                    calculo.totalNaoEssenciais())) {
                paraSalvar.add(existente);
            }

            cursor = cursor.plusMonths(1);
        }

        if (!paraSalvar.isEmpty()) {
            List<ResumoMensal> salvos = resumoMensalRepository.saveAll(paraSalvar);
            for (ResumoMensal salvo : salvos) {
                resumosPersistidosPorMes.put(salvo.getMesReferencia(), salvo);
            }
        }

        List<ResumoMensal> historicoOrdenado = resumosPersistidosPorMes.values()
                .stream()
                .sorted(Comparator.comparing(ResumoMensal::getMesReferencia))
                .toList();

        List<ResumoMensalResponse> historicoResumos = historicoOrdenado.stream()
                .map(this::toResumoResponse)
                .toList();

        CalculoMes calculoMesAtual = calcularTotaisDoMes(
                mesAtualSistema,
                perfil,
                gastosFixosInformativos,
                rendasPorMes,
                despesasPorMes);

        return new ResumosConsolidados(
                perfil,
                gastosFixosInformativos,
                rendasPorMes,
                despesasPorMes,
                resumosPersistidosPorMes,
                historicoOrdenado,
                historicoResumos,
                mesesEncerradosNoAcesso,
                calculoMesAtual);
    }

    private Map<String, ResumoMensal> carregarResumosPersistidos(UUID usuarioId) {
        List<ResumoMensal> existentes = resumoMensalRepository
                .findAllByUsuarioUsuarioIdOrderByMesReferenciaAsc(usuarioId);
        Map<String, ResumoMensal> mapa = new LinkedHashMap<>();
        for (ResumoMensal resumo : existentes) {
            mapa.put(resumo.getMesReferencia(), resumo);
        }
        return mapa;
    }

    private Map<YearMonth, BigDecimal> agruparRendasPorMes(List<Renda> rendas) {
        Map<YearMonth, BigDecimal> mapa = new HashMap<>();
        for (Renda renda : rendas) {
            if (renda.getDataRenda() == null) {
                continue;
            }
            YearMonth mes = YearMonth.from(renda.getDataRenda());
            mapa.merge(mes, normalizarMoeda(renda.getValorRenda()), BigDecimal::add);
        }
        return mapa;
    }

    private Map<YearMonth, List<Despesa>> agruparDespesasPorMes(List<Despesa> despesas) {
        Map<YearMonth, List<Despesa>> mapa = new HashMap<>();
        for (Despesa despesa : despesas) {
            if (despesa.getDataDaDespesa() == null) {
                continue;
            }
            YearMonth mes = YearMonth.from(despesa.getDataDaDespesa());
            mapa.computeIfAbsent(mes, chave -> new ArrayList<>()).add(despesa);
        }
        return mapa;
    }

    private YearMonth resolverMesInicial(
            Usuario usuario,
            Map<YearMonth, BigDecimal> rendasPorMes,
            Map<YearMonth, List<Despesa>> despesasPorMes,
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

    private CalculoMes calcularTotaisDoMes(
            YearMonth mes,
            PerfilFinanceiro perfil,
            BigDecimal gastosFixosInformativos,
            Map<YearMonth, BigDecimal> rendasPorMes,
            Map<YearMonth, List<Despesa>> despesasPorMes) {

        BigDecimal totalLancadoRenda = rendasPorMes.getOrDefault(mes, BigDecimal.ZERO);
        BigDecimal rendaTotal = rendaService.calcularRendaTotalDoMes(totalLancadoRenda, perfil);

        BigDecimal totalEssenciais = BigDecimal.ZERO;
        BigDecimal totalNaoEssenciais = BigDecimal.ZERO;

        for (Despesa despesa : despesasPorMes.getOrDefault(mes, List.of())) {
            BigDecimal valor = normalizarMoeda(despesa.getValorDaDespesa());
            if (despesa.isEssencial()) {
                totalEssenciais = totalEssenciais.add(valor);
            } else {
                totalNaoEssenciais = totalNaoEssenciais.add(valor);
            }
        }

        totalEssenciais = normalizarMoeda(totalEssenciais);
        totalNaoEssenciais = normalizarMoeda(totalNaoEssenciais);
        BigDecimal totalDespesas = normalizarMoeda(totalEssenciais.add(totalNaoEssenciais));
        // RD05: Poupado do mes pode ser negativo
        BigDecimal valorPoupado = normalizarMoeda(rendaTotal.subtract(totalDespesas));

        return new CalculoMes(
                rendaTotal,
                totalDespesas,
                gastosFixosInformativos,
                valorPoupado,
                totalEssenciais,
                totalNaoEssenciais);
    }

    private List<CategoriaResumoDashboardResponse> montarCategoriasResumo(
            List<Categoria> categorias,
            List<Despesa> despesasDoMes) {

        Map<UUID, BigDecimal> gastosPorCategoria = new HashMap<>();
        for (Despesa despesa : despesasDoMes) {
            if (despesa.getCategoria() == null || despesa.getCategoria().getIdCategoria() == null) {
                continue;
            }
            UUID idCategoria = despesa.getCategoria().getIdCategoria();
            gastosPorCategoria.merge(idCategoria, normalizarMoeda(despesa.getValorDaDespesa()), BigDecimal::add);
        }

        return categorias.stream()
                .map(categoria -> new CategoriaResumoDashboardResponse(
                        categoria.getIdCategoria(),
                        categoria.getNomeCategoria(),
                        normalizarMoeda(categoria.getLimiteMensal()),
                        normalizarMoeda(gastosPorCategoria.getOrDefault(categoria.getIdCategoria(), BigDecimal.ZERO))))
                .sorted(Comparator.comparing(CategoriaResumoDashboardResponse::totalGasto, Comparator.reverseOrder())
                        .thenComparing(CategoriaResumoDashboardResponse::nomeCategoria, String.CASE_INSENSITIVE_ORDER))
                .toList();
    }

    /**
     * RD06: Gastos fixos mensais do usuario e dos dependentes sao apenas informativos.
     */
    private BigDecimal calcularGastosFixosInformativos(
            PerfilFinanceiro perfil,
            List<Dependente> dependentes) {
        BigDecimal fixosUsuario = perfil != null ? normalizarMoeda(perfil.getGastosFixosMensais()) : zero();
        BigDecimal fixosDependentes = dependentes.stream()
                .map(Dependente::getGastosFixosMensais)
                .map(this::normalizarMoeda)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        return normalizarMoeda(fixosUsuario.add(fixosDependentes));
    }

    private ResumoMensalResponse toResumoResponse(ResumoMensal resumo) {
        return new ResumoMensalResponse(
                resumo.getIdResumo(),
                resumo.getMesReferencia(),
                normalizarMoeda(resumo.getRendaTotal()),
                normalizarMoeda(resumo.getTotalDespesas()),
                normalizarMoeda(resumo.getTotalGastosFixos()),
                normalizarMoeda(resumo.getValorPoupado()),
                normalizarMoeda(resumo.getTotalEssenciais()),
                normalizarMoeda(resumo.getTotalNaoEssenciais()));
    }

    private PerfilFinanceiroResponse toPerfilResponseSeguro(PerfilFinanceiro perfil) {
        if (perfil == null) {
            return new PerfilFinanceiroResponse(
                    null,
                    TipoRenda.FIXA,
                    zero(),
                    zero(),
                    zero(),
                    zero());
        }
        return new PerfilFinanceiroResponse(
                perfil.getId(),
                perfil.getTipoRenda(),
                normalizarMoeda(perfil.getRendaMensal()),
                normalizarMoeda(perfil.getGastosFixosMensais()),
                normalizarMoeda(perfil.getMetaEconomiaMensal()),
                normalizarMoeda(perfil.getTetoGastosGlobal()));
    }

    private BigDecimal normalizarMoeda(BigDecimal valor) {
        return PerfilFinanceiroService.normalizarMoeda(valor);
    }

    private BigDecimal zero() {
        return BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);
    }

    private record CalculoMes(
            BigDecimal rendaTotal,
            BigDecimal totalDespesas,
            BigDecimal totalGastosFixos,
            BigDecimal valorPoupado,
            BigDecimal totalEssenciais,
            BigDecimal totalNaoEssenciais) {
    }

    private record ResumosConsolidados(
            PerfilFinanceiro perfil,
            BigDecimal gastosFixosInformativos,
            Map<YearMonth, BigDecimal> rendasPorMes,
            Map<YearMonth, List<Despesa>> despesasPorMes,
            Map<String, ResumoMensal> resumosPersistidosPorMes,
            List<ResumoMensal> historicoOrdenado,
            List<ResumoMensalResponse> historicoResumos,
            List<String> mesesEncerradosNoAcesso,
            CalculoMes calculoMesAtual) {
    }
}