package com.budgeit.service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.time.YearMonth;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.budgeit.dto.categoria.CategoriaResponse;
import com.budgeit.dto.dashboard.ResumoMensalResponse;
import com.budgeit.dto.dependente.DependenteResponse;
import com.budgeit.dto.despesa.AtualizarDespesaRequest;
import com.budgeit.dto.despesa.BalancoMensalDespesasResponse;
import com.budgeit.dto.despesa.ContextoDespesasResponse;
import com.budgeit.dto.despesa.CriarDespesaRequest;
import com.budgeit.dto.despesa.DespesaResponse;
import com.budgeit.dto.despesa.ValidacaoTetoDespesaResponse;
import com.budgeit.dto.despesa.ValidarTetoDespesaRequest;
import com.budgeit.dto.perfil.PerfilFinanceiroResponse;
import com.budgeit.entity.Categoria;
import com.budgeit.entity.Dependente;
import com.budgeit.entity.Despesa;
import com.budgeit.entity.PerfilFinanceiro;
import com.budgeit.entity.PreferenciasNotificacao;
import com.budgeit.entity.Renda;
import com.budgeit.entity.Usuario;
import com.budgeit.exception.RegraNegocioException;
import com.budgeit.repository.CategoriaRepository;
import com.budgeit.repository.DependenteRepository;
import com.budgeit.repository.DespesaRepository;
import com.budgeit.repository.PerfilFinanceiroRepository;

import jakarta.persistence.EntityNotFoundException;

@Service
public class DespesaService {

    private static final BigDecimal CEM = new BigDecimal("100");
    private static final BigDecimal MARCO_80 = new BigDecimal("80.00");
    private static final BigDecimal MARCO_90 = new BigDecimal("90.00");
    private static final int MESES_EVOLUCAO = 6;
    // Evita arredondamento para o dia seguinte em colunas timestamp com precisão de microssegundos no PostgreSQL
    private static final LocalTime FIM_DO_DIA = LocalTime.of(23, 59, 59, 999_000_000);

    private static final String MENSAGEM_DESPESA_NAO_ENCONTRADA = "Despesa não encontrada.";
    private static final String MENSAGEM_CATEGORIA_NAO_ENCONTRADA = "Categoria não encontrada para o usuário autenticado.";
    private static final String MENSAGEM_DEPENDENTE_NAO_ENCONTRADO = "Dependente não encontrado para o usuário autenticado.";

    private final DespesaRepository despesaRepository;
    private final CategoriaRepository categoriaRepository;
    private final DependenteRepository dependenteRepository;
    private final PerfilFinanceiroRepository perfilFinanceiroRepository;
    private final RendaService rendaService;
    private final CategoriaService categoriaService;
    private final DependenteService dependenteService;
    private final UsuarioService usuarioService;

    public DespesaService(
            DespesaRepository despesaRepository,
            CategoriaRepository categoriaRepository,
            DependenteRepository dependenteRepository,
            PerfilFinanceiroRepository perfilFinanceiroRepository,
            RendaService rendaService,
            CategoriaService categoriaService,
            DependenteService dependenteService,
            UsuarioService usuarioService) {
        this.despesaRepository = despesaRepository;
        this.categoriaRepository = categoriaRepository;
        this.dependenteRepository = dependenteRepository;
        this.perfilFinanceiroRepository = perfilFinanceiroRepository;
        this.rendaService = rendaService;
        this.categoriaService = categoriaService;
        this.dependenteService = dependenteService;
        this.usuarioService = usuarioService;
    }

    @Transactional(readOnly = true)
    public List<DespesaResponse> listarComFiltros(
            String mesReferencia,
            UUID idCategoria,
            UUID idDependente,
            Boolean somenteUsuario,
            Boolean essencial,
            String tag) {

        Usuario usuario = usuarioService.obterUsuarioAutenticado();
        UUID usuarioId = usuario.getUsuarioId();

        List<Despesa> base;
        if (mesReferencia != null && !mesReferencia.isBlank()) {
            YearMonth mes = RendaService.parseMesReferencia(mesReferencia);
            base = buscarDespesasDoMes(usuarioId, mes);
        } else {
            base = despesaRepository.findAllByUsuarioUsuarioId(usuarioId);
        }

        String tagFiltroNormalizada = normalizarTagParaComparacao(tag);

        return base.stream()
                .filter(despesa -> idCategoria == null
                        || (despesa.getCategoria() != null
                                && idCategoria.equals(despesa.getCategoria().getIdCategoria())))
                .filter(despesa -> filtrarPorVinculo(despesa, idDependente, somenteUsuario))
                .filter(despesa -> essencial == null || despesa.isEssencial() == essencial)
                .filter(despesa -> tagFiltroNormalizada == null || possuiTag(despesa, tagFiltroNormalizada))
                .sorted(ordenacaoPadrao())
                .map(this::toResponse)
                .toList();
    }

    @Transactional
    public ContextoDespesasResponse obterContexto(String mesReferencia) {
        Usuario usuario = usuarioService.obterUsuarioAutenticado();
        UUID usuarioId = usuario.getUsuarioId();
        YearMonth mesBase = RendaService.resolverMesReferenciaOuAtual(mesReferencia);

        List<CategoriaResponse> categorias = categoriaService.listarDoUsuarioAutenticado();
        List<DependenteResponse> dependentes = dependenteService.listarDoUsuarioAutenticado();
        PerfilFinanceiro perfil = perfilFinanceiroRepository.findByUsuario_UsuarioId(usuarioId)
                .orElse(null);

        List<ResumoMensalResponse> resumosMensais = montarEvolucaoUltimosMeses(
                usuarioId, mesBase, perfil, dependentes);

        List<Despesa> despesas = (mesReferencia != null && !mesReferencia.isBlank())
                ? buscarDespesasDoMes(usuarioId, mesBase)
                : despesaRepository.findAllByUsuarioUsuarioId(usuarioId);

        List<DespesaResponse> despesasResponse = despesas.stream()
                .sorted(ordenacaoPadrao())
                .map(this::toResponse)
                .toList();

        return new ContextoDespesasResponse(
                categorias,
                dependentes,
                toPerfilResponse(perfil),
                resumosMensais,
                despesasResponse);
    }

    @Transactional(readOnly = true)
    public BalancoMensalDespesasResponse obterBalancoMensal(String mesReferencia) {
        Usuario usuario = usuarioService.obterUsuarioAutenticado();
        YearMonth mes = RendaService.resolverMesReferenciaOuAtual(mesReferencia);

        List<Despesa> despesasDoMes = buscarDespesasDoMes(usuario.getUsuarioId(), mes);

        BigDecimal totalEssenciais = BigDecimal.ZERO;
        BigDecimal totalNaoEssenciais = BigDecimal.ZERO;

        for (Despesa despesa : despesasDoMes) {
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

        return new BalancoMensalDespesasResponse(
                mes.toString(),
                totalDespesas,
                totalEssenciais,
                totalNaoEssenciais,
                calcularPercentual(totalEssenciais, totalDespesas),
                calcularPercentual(totalNaoEssenciais, totalDespesas),
                despesasDoMes.size());
    }

    @Transactional(readOnly = true)
    public DespesaResponse buscarPorId(UUID idDespesa) {
        Usuario usuario = usuarioService.obterUsuarioAutenticado();
        Despesa despesa = buscarEntidadeDoUsuarioOuFalhar(idDespesa, usuario.getUsuarioId());
        return toResponse(despesa);
    }

    @Transactional(readOnly = true)
    public ValidacaoTetoDespesaResponse validarTeto(ValidarTetoDespesaRequest request) {
        Usuario usuario = usuarioService.obterUsuarioAutenticado();
        Categoria categoria = buscarCategoriaDoUsuarioOuFalhar(request.idCategoria(), usuario.getUsuarioId());
        return avaliarImpactoNoTeto(
                usuario.getUsuarioId(),
                categoria,
                normalizarMoeda(request.valorDespesa()),
                request.dataDespesa(),
                request.idDespesaIgnorada());
    }

    @Transactional
    public DespesaResponse criar(CriarDespesaRequest request, boolean confirmarExcesso) {
        Usuario usuario = usuarioService.obterUsuarioAutenticado();
        UUID usuarioId = usuario.getUsuarioId();

        Categoria categoria = buscarCategoriaDoUsuarioOuFalhar(request.idCategoria(), usuarioId);
        Dependente dependente = buscarDependenteOpcionalDoUsuario(request.idDependente(), usuarioId);
        BigDecimal valorNormalizado = normalizarMoeda(request.valorDespesa());

        if (!confirmarExcesso) {
            validarConfirmacaoDeTeto(usuarioId, categoria, valorNormalizado, request.dataDespesa(), null);
        }

        Despesa despesa = new Despesa(
                null,
                valorNormalizado,
                request.dataDespesa().atStartOfDay(),
                Boolean.TRUE.equals(request.essencial()),
                request.observacao().trim(),
                normalizarTags(request.tags()),
                usuario,
                categoria,
                dependente);

        Despesa salva = despesaRepository.save(despesa);
        return toResponse(salva);
    }

    @Transactional
    public DespesaResponse atualizar(
            UUID idDespesa,
            AtualizarDespesaRequest request,
            boolean confirmarExcesso) {

        Usuario usuario = usuarioService.obterUsuarioAutenticado();
        UUID usuarioId = usuario.getUsuarioId();

        Despesa despesa = buscarEntidadeDoUsuarioOuFalhar(idDespesa, usuarioId);
        Categoria categoria = buscarCategoriaDoUsuarioOuFalhar(request.idCategoria(), usuarioId);
        Dependente dependente = buscarDependenteOpcionalDoUsuario(request.idDependente(), usuarioId);
        BigDecimal valorNormalizado = normalizarMoeda(request.valorDespesa());

        if (!confirmarExcesso) {
            validarConfirmacaoDeTeto(usuarioId, categoria, valorNormalizado, request.dataDespesa(), idDespesa);
        }

        despesa.setValorDaDespesa(valorNormalizado);
        despesa.setDataDaDespesa(request.dataDespesa().atStartOfDay());
        despesa.setEssencial(Boolean.TRUE.equals(request.essencial()));
        despesa.setObservacao(request.observacao().trim());
        despesa.substituirTags(normalizarTags(request.tags()));
        despesa.setCategoria(categoria);
        despesa.setDependente(dependente);

        Despesa atualizada = despesaRepository.save(despesa);
        return toResponse(atualizada);
    }

    @Transactional
    public void excluir(UUID idDespesa) {
        Usuario usuario = usuarioService.obterUsuarioAutenticado();
        Despesa despesa = buscarEntidadeDoUsuarioOuFalhar(idDespesa, usuario.getUsuarioId());
        despesaRepository.delete(despesa);
    }

    private void validarConfirmacaoDeTeto(
            UUID usuarioId,
            Categoria categoria,
            BigDecimal valorDespesa,
            LocalDate dataDespesa,
            UUID idDespesaIgnorada) {

        ValidacaoTetoDespesaResponse validacao = avaliarImpactoNoTeto(
                usuarioId, categoria, valorDespesa, dataDespesa, idDespesaIgnorada);

        if (validacao.requerConfirmacao()) {
            String mensagem = String.join(" ", validacao.alertas());
            if (mensagem.isBlank()) {
                mensagem = "Esta despesa atinge ou ultrapassa o teto configurado. Confirme para prosseguir.";
            }
            throw new RegraNegocioException(mensagem, HttpStatus.UNPROCESSABLE_CONTENT);
        }
    }

    private ValidacaoTetoDespesaResponse avaliarImpactoNoTeto(
            UUID usuarioId,
            Categoria categoria,
            BigDecimal valorDespesa,
            LocalDate dataDespesa,
            UUID idDespesaIgnorada) {

        YearMonth mes = YearMonth.from(dataDespesa);
        List<Despesa> despesasDoMes = buscarDespesasDoMes(usuarioId, mes);
        PerfilFinanceiro perfil = perfilFinanceiroRepository.findByUsuario_UsuarioId(usuarioId)
                .orElse(null);

        BigDecimal gastoAtualGlobal = BigDecimal.ZERO;
        BigDecimal gastoAtualCategoria = BigDecimal.ZERO;

        for (Despesa item : despesasDoMes) {
            if (idDespesaIgnorada != null && idDespesaIgnorada.equals(item.getIdDespesa())) {
                continue;
            }
            BigDecimal valor = normalizarMoeda(item.getValorDaDespesa());
            gastoAtualGlobal = gastoAtualGlobal.add(valor);
            if (item.getCategoria() != null
                    && categoria.getIdCategoria().equals(item.getCategoria().getIdCategoria())) {
                gastoAtualCategoria = gastoAtualCategoria.add(valor);
            }
        }

        gastoAtualGlobal = normalizarMoeda(gastoAtualGlobal);
        gastoAtualCategoria = normalizarMoeda(gastoAtualCategoria);

        BigDecimal gastoProjetadoCategoria = normalizarMoeda(gastoAtualCategoria.add(valorDespesa));
        BigDecimal gastoProjetadoGlobal = normalizarMoeda(gastoAtualGlobal.add(valorDespesa));

        BigDecimal limiteCategoria = normalizarMoeda(categoria.getLimiteMensal());
        boolean possuiTetoCategoria = limiteCategoria.compareTo(BigDecimal.ZERO) > 0;
        boolean tetoCategoriaAtingido = categoria.isLimiteUltrapassado(gastoProjetadoCategoria);
        boolean tetoCategoriaUltrapassado = possuiTetoCategoria
                && gastoProjetadoCategoria.compareTo(limiteCategoria) > 0;
        BigDecimal excessoCategoria = tetoCategoriaUltrapassado
                ? normalizarMoeda(gastoProjetadoCategoria.subtract(limiteCategoria))
                : zero();
        BigDecimal percentualCategoria = possuiTetoCategoria
                ? calcularPercentual(gastoProjetadoCategoria, limiteCategoria)
                : zero();

        BigDecimal tetoGlobal = perfil != null ? normalizarMoeda(perfil.getTetoGastosGlobal()) : zero();
        boolean possuiTetoGlobal = tetoGlobal.compareTo(BigDecimal.ZERO) > 0;
        boolean tetoGlobalAtingido = possuiTetoGlobal
                && gastoProjetadoGlobal.compareTo(tetoGlobal) >= 0;
        boolean tetoGlobalUltrapassado = possuiTetoGlobal
                && gastoProjetadoGlobal.compareTo(tetoGlobal) > 0;
        BigDecimal excessoGlobal = tetoGlobalUltrapassado
                ? normalizarMoeda(gastoProjetadoGlobal.subtract(tetoGlobal))
                : zero();
        BigDecimal percentualGlobal = possuiTetoGlobal
                ? calcularPercentual(gastoProjetadoGlobal, tetoGlobal)
                : zero();

        PreferenciasNotificacao preferencias = perfil != null
                ? perfil.getPreferenciasNotificacao()
                : PreferenciasNotificacao.padrao();

        List<String> alertas = montarAlertasDeTeto(
                categoria.getNomeCategoria(),
                tetoCategoriaAtingido,
                tetoCategoriaUltrapassado,
                excessoCategoria,
                tetoGlobalAtingido,
                tetoGlobalUltrapassado,
                excessoGlobal,
                percentualGlobal,
                possuiTetoGlobal,
                preferencias);

        boolean requerConfirmacao = tetoCategoriaAtingido || tetoGlobalAtingido;

        return new ValidacaoTetoDespesaResponse(
                mes.toString(),
                categoria.getIdCategoria(),
                categoria.getNomeCategoria(),
                limiteCategoria,
                gastoAtualCategoria,
                gastoProjetadoCategoria,
                excessoCategoria,
                percentualCategoria,
                tetoCategoriaAtingido,
                tetoCategoriaUltrapassado,
                tetoGlobal,
                gastoAtualGlobal,
                gastoProjetadoGlobal,
                excessoGlobal,
                percentualGlobal,
                tetoGlobalAtingido,
                tetoGlobalUltrapassado,
                requerConfirmacao,
                alertas);
    }

    private List<String> montarAlertasDeTeto(
            String nomeCategoria,
            boolean tetoCategoriaAtingido,
            boolean tetoCategoriaUltrapassado,
            BigDecimal excessoCategoria,
            boolean tetoGlobalAtingido,
            boolean tetoGlobalUltrapassado,
            BigDecimal excessoGlobal,
            BigDecimal percentualGlobal,
            boolean possuiTetoGlobal,
            PreferenciasNotificacao preferencias) {

        List<String> alertas = new ArrayList<>();

        if (tetoCategoriaUltrapassado) {
            alertas.add(String.format(
                    Locale.ROOT,
                    "Teto da categoria %s será ultrapassado em R$ %.2f.",
                    nomeCategoria,
                    excessoCategoria));
        } else if (tetoCategoriaAtingido) {
            alertas.add(String.format(
                    Locale.ROOT,
                    "Teto da categoria %s será atingido (100%% do limite).",
                    nomeCategoria));
        }

        if (tetoGlobalUltrapassado) {
            alertas.add(String.format(
                    Locale.ROOT,
                    "Teto de gastos global será ultrapassado em R$ %.2f.",
                    excessoGlobal));
        } else if (tetoGlobalAtingido) {
            alertas.add("Teto de gastos global será atingido (100% do limite).");
        } else if (possuiTetoGlobal && preferencias != null) {
            if (preferencias.isAlertaTeto90() && percentualGlobal.compareTo(MARCO_90) >= 0) {
                alertas.add(String.format(
                        Locale.ROOT,
                        "Atenção: seus gastos atingirão %.2f%% do teto mensal global.",
                        percentualGlobal));
            } else if (preferencias.isAlertaTeto80() && percentualGlobal.compareTo(MARCO_80) >= 0) {
                alertas.add(String.format(
                        Locale.ROOT,
                        "Atenção: seus gastos atingirão %.2f%% do teto mensal global.",
                        percentualGlobal));
            }
        }

        return alertas;
    }

    private List<ResumoMensalResponse> montarEvolucaoUltimosMeses(
            UUID usuarioId,
            YearMonth mesBase,
            PerfilFinanceiro perfil,
            List<DependenteResponse> dependentes) {

        YearMonth mesInicial = mesBase.minusMonths(MESES_EVOLUCAO - 1L);
        LocalDate dataInicio = mesInicial.atDay(1);
        LocalDate dataFim = mesBase.atEndOfMonth();

        List<Despesa> despesasPeriodo = despesaRepository.findAllByUsuarioUsuarioIdAndDataDaDespesaBetween(
                usuarioId, dataInicio.atStartOfDay(), dataFim.atTime(FIM_DO_DIA));
        List<Renda> rendasPeriodo = rendaService.listarEntidadesNoPeriodo(usuarioId, dataInicio, dataFim);

        BigDecimal gastosFixosInformativos = calcularGastosFixosInformativos(perfil, dependentes);

        List<ResumoMensalResponse> resumos = new ArrayList<>(MESES_EVOLUCAO);
        for (int i = 0; i < MESES_EVOLUCAO; i++) {
            YearMonth mes = mesInicial.plusMonths(i);

            BigDecimal totalLancadoRenda = rendasPeriodo.stream()
                    .filter(r -> YearMonth.from(r.getDataRenda()).equals(mes))
                    .map(Renda::getValorRenda)
                    .reduce(BigDecimal.ZERO, BigDecimal::add);

            BigDecimal rendaTotal = rendaService.calcularRendaTotalDoMes(totalLancadoRenda, perfil);

            BigDecimal totalEssenciais = BigDecimal.ZERO;
            BigDecimal totalNaoEssenciais = BigDecimal.ZERO;

            for (Despesa despesa : despesasPeriodo) {
                if (!despesa.pertenceAoMes(mes)) {
                    continue;
                }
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
            // RD05: Poupado do mês = Renda do mês - Despesas do mês (pode ser negativo)
            BigDecimal valorPoupado = normalizarMoeda(rendaTotal.subtract(totalDespesas));

            resumos.add(new ResumoMensalResponse(
                    null,
                    mes.toString(),
                    rendaTotal,
                    totalDespesas,
                    gastosFixosInformativos,
                    valorPoupado,
                    totalEssenciais,
                    totalNaoEssenciais));
        }

        return resumos;
    }

    private BigDecimal calcularGastosFixosInformativos(
            PerfilFinanceiro perfil,
            List<DependenteResponse> dependentes) {
        BigDecimal fixosUsuario = perfil != null ? normalizarMoeda(perfil.getGastosFixosMensais()) : zero();
        BigDecimal fixosDependentes = dependentes.stream()
                .map(DependenteResponse::gastosFixosMensais)
                .map(this::normalizarMoeda)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        return normalizarMoeda(fixosUsuario.add(fixosDependentes));
    }

    private List<Despesa> buscarDespesasDoMes(UUID usuarioId, YearMonth mes) {
        LocalDateTime inicio = mes.atDay(1).atStartOfDay();
        LocalDateTime fim = mes.atEndOfMonth().atTime(FIM_DO_DIA);
        return despesaRepository.findAllByUsuarioUsuarioIdAndDataDaDespesaBetween(usuarioId, inicio, fim);
    }

    private Despesa buscarEntidadeDoUsuarioOuFalhar(UUID idDespesa, UUID usuarioId) {
        return despesaRepository.findByIdDespesaAndUsuarioUsuarioId(idDespesa, usuarioId)
                .orElseThrow(() -> new EntityNotFoundException(MENSAGEM_DESPESA_NAO_ENCONTRADA));
    }

    private Categoria buscarCategoriaDoUsuarioOuFalhar(UUID idCategoria, UUID usuarioId) {
        return categoriaRepository.findByIdCategoriaAndUsuarioUsuarioId(idCategoria, usuarioId)
                .orElseThrow(() -> new EntityNotFoundException(MENSAGEM_CATEGORIA_NAO_ENCONTRADA));
    }

    private Dependente buscarDependenteOpcionalDoUsuario(UUID idDependente, UUID usuarioId) {
        if (idDependente == null) {
            return null;
        }
        return dependenteRepository.findByIdDependenteAndUsuarioUsuarioId(idDependente, usuarioId)
                .orElseThrow(() -> new EntityNotFoundException(MENSAGEM_DEPENDENTE_NAO_ENCONTRADO));
    }

    private boolean filtrarPorVinculo(Despesa despesa, UUID idDependente, Boolean somenteUsuario) {
        if (idDependente != null) {
            return despesa.getDependente() != null
                    && idDependente.equals(despesa.getDependente().getIdDependente());
        }
        if (Boolean.TRUE.equals(somenteUsuario)) {
            return despesa.getDependente() == null;
        }
        return true;
    }

    private boolean possuiTag(Despesa despesa, String tagFiltroNormalizada) {
        if (despesa.getTags() == null || despesa.getTags().isEmpty()) {
            return false;
        }
        return despesa.getTags().stream()
                .map(this::normalizarTagParaComparacao)
                .anyMatch(tagFiltroNormalizada::equals);
    }

    private List<String> normalizarTags(List<String> tags) {
        if (tags == null || tags.isEmpty()) {
            return List.of();
        }
        Map<String, String> unicas = new LinkedHashMap<>();
        for (String tag : tags) {
            if (tag == null) {
                continue;
            }
            String limpa = tag.trim();
            if (limpa.isEmpty()) {
                continue;
            }
            String chave = normalizarTagParaComparacao(limpa);
            unicas.putIfAbsent(chave, limpa);
        }
        return new ArrayList<>(unicas.values());
    }

    private String normalizarTagParaComparacao(String tag) {
        if (tag == null) {
            return null;
        }
        String limpa = tag.trim();
        if (limpa.startsWith("#")) {
            limpa = limpa.substring(1).trim();
        }
        if (limpa.isEmpty()) {
            return null;
        }
        return limpa.toLowerCase(Locale.ROOT);
    }

    private BigDecimal calcularPercentual(BigDecimal parte, BigDecimal total) {
        if (total == null || total.compareTo(BigDecimal.ZERO) <= 0) {
            return zero();
        }
        return parte.multiply(CEM).divide(total, 2, RoundingMode.HALF_UP);
    }

    private Comparator<Despesa> ordenacaoPadrao() {
        return Comparator.comparing(Despesa::getDataDaDespesa, Comparator.reverseOrder())
                .thenComparing(Despesa::getObservacao, Comparator.nullsLast(String.CASE_INSENSITIVE_ORDER));
    }

    private BigDecimal normalizarMoeda(BigDecimal valor) {
        return PerfilFinanceiroService.normalizarMoeda(valor);
    }

    private BigDecimal zero() {
        return BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);
    }

    private DespesaResponse toResponse(Despesa despesa) {
        return new DespesaResponse(
                despesa.getIdDespesa(),
                normalizarMoeda(despesa.getValorDaDespesa()),
                despesa.getDataDaDespesa().toLocalDate(),
                despesa.isEssencial(),
                despesa.getObservacao(),
                despesa.getTags() != null ? List.copyOf(despesa.getTags()) : List.of(),
                despesa.getCategoria().getIdCategoria(),
                despesa.getDependente() != null ? despesa.getDependente().getIdDependente() : null);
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