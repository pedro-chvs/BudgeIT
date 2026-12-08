package com.budgeit.service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.budgeit.dto.categoria.AtualizarTetoCategoriaRequest;
import com.budgeit.dto.categoria.CategoriaResponse;
import com.budgeit.dto.categoria.CriarCategoriaRequest;
import com.budgeit.entity.Categoria;
import com.budgeit.entity.Usuario;
import com.budgeit.exception.RegraNegocioException;
import com.budgeit.repository.CategoriaRepository;
import com.budgeit.repository.DespesaRepository;

import jakarta.persistence.EntityNotFoundException;

@Service
public class CategoriaService {

    public static final List<String> CATEGORIAS_PADRAO = List.of(
            "Moradia",
            "Alimentação",
            "Transporte",
            "Saúde",
            "Educação",
            "Lazer");

    private static final String MENSAGEM_CATEGORIA_NAO_ENCONTRADA = "Categoria não encontrada.";
    private static final String MENSAGEM_NOME_DUPLICADO = "Já existe uma categoria cadastrada com este nome.";
    private static final String MENSAGEM_PADRAO_NAO_REMOVIVEL =
            "Categorias padrão do sistema não podem ser removidas.";
    private static final String MENSAGEM_POSSUI_DESPESAS =
            "Não é possível remover uma categoria que possui despesas vinculadas.";

    private final CategoriaRepository categoriaRepository;
    private final DespesaRepository despesaRepository;
    private final UsuarioService usuarioService;

    public CategoriaService(
            CategoriaRepository categoriaRepository,
            DespesaRepository despesaRepository,
            UsuarioService usuarioService) {
        this.categoriaRepository = categoriaRepository;
        this.despesaRepository = despesaRepository;
        this.usuarioService = usuarioService;
    }

    @Transactional
    public List<CategoriaResponse> listarDoUsuarioAutenticado() {
        Usuario usuario = usuarioService.obterUsuarioAutenticado();
        List<Categoria> categorias = garantirCategoriasPadrao(usuario);

        return categorias.stream()
                .sorted(ordenacaoCategorias())
                .map(this::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public CategoriaResponse buscarPorId(UUID idCategoria) {
        Usuario usuario = usuarioService.obterUsuarioAutenticado();
        Categoria categoria = buscarEntidadeDoUsuarioOuFalhar(idCategoria, usuario.getUsuarioId());
        return toResponse(categoria);
    }

    @Transactional
    public CategoriaResponse criar(CriarCategoriaRequest request) {
        Usuario usuario = usuarioService.obterUsuarioAutenticado();
        String nomeNormalizado = request.nomeCategoria().trim();

        if (categoriaRepository.existsByNomeCategoriaIgnoreCaseAndUsuarioUsuarioId(
                nomeNormalizado, usuario.getUsuarioId())) {
            throw new RegraNegocioException(MENSAGEM_NOME_DUPLICADO, HttpStatus.CONFLICT);
        }

        Categoria novaCategoria = new Categoria(
                null,
                nomeNormalizado,
                normalizarMoeda(request.limiteMensal()),
                true,
                usuario);

        Categoria salva = categoriaRepository.save(novaCategoria);
        return toResponse(salva);
    }

    @Transactional
    public CategoriaResponse atualizarTeto(UUID idCategoria, AtualizarTetoCategoriaRequest request) {
        Usuario usuario = usuarioService.obterUsuarioAutenticado();
        Categoria categoria = buscarEntidadeDoUsuarioOuFalhar(idCategoria, usuario.getUsuarioId());

        categoria.atualizarLimiteMensal(normalizarMoeda(request.limiteMensal()));
        Categoria atualizada = categoriaRepository.save(categoria);
        return toResponse(atualizada);
    }

    @Transactional
    public void excluir(UUID idCategoria) {
        Usuario usuario = usuarioService.obterUsuarioAutenticado();
        UUID usuarioId = usuario.getUsuarioId();
        Categoria categoria = buscarEntidadeDoUsuarioOuFalhar(idCategoria, usuarioId);

        if (!categoria.isPersonalizada()) {
            throw new RegraNegocioException(MENSAGEM_PADRAO_NAO_REMOVIVEL, HttpStatus.UNPROCESSABLE_CONTENT);
        }

        boolean possuiDespesas = !despesaRepository
                .findAllByUsuarioUsuarioIdAndCategoriaIdCategoria(usuarioId, idCategoria)
                .isEmpty();
        if (possuiDespesas) {
            throw new RegraNegocioException(MENSAGEM_POSSUI_DESPESAS, HttpStatus.CONFLICT);
        }

        categoriaRepository.delete(categoria);
    }

    /**
     * RF03: Garante que o usuário possua a cópia das 6 categorias padrão do sistema.
     */
    @Transactional
    public List<Categoria> garantirCategoriasPadrao(Usuario usuario) {
        List<Categoria> existentes = new ArrayList<>(
                categoriaRepository.findAllByUsuarioUsuarioId(usuario.getUsuarioId()));

        Set<String> nomesExistentes = existentes.stream()
                .map(categoria -> categoria.getNomeCategoria().trim().toLowerCase(Locale.ROOT))
                .collect(Collectors.toSet());

        List<Categoria> novasPadrao = new ArrayList<>();
        BigDecimal zero = BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);

        for (String nomePadrao : CATEGORIAS_PADRAO) {
            if (!nomesExistentes.contains(nomePadrao.toLowerCase(Locale.ROOT))) {
                novasPadrao.add(new Categoria(null, nomePadrao, zero, false, usuario));
            }
        }

        if (!novasPadrao.isEmpty()) {
            existentes.addAll(categoriaRepository.saveAll(novasPadrao));
        }

        return existentes;
    }

    private Categoria buscarEntidadeDoUsuarioOuFalhar(UUID idCategoria, UUID usuarioId) {
        return categoriaRepository.findByIdCategoriaAndUsuarioUsuarioId(idCategoria, usuarioId)
                .orElseThrow(() -> new EntityNotFoundException(MENSAGEM_CATEGORIA_NAO_ENCONTRADA));
    }

    private Comparator<Categoria> ordenacaoCategorias() {
        return Comparator.comparing(Categoria::isPersonalizada)
                .thenComparingInt(this::indiceOrdemPadrao)
                .thenComparing(Categoria::getNomeCategoria, String.CASE_INSENSITIVE_ORDER);
    }

    private int indiceOrdemPadrao(Categoria categoria) {
        if (categoria.isPersonalizada()) {
            return Integer.MAX_VALUE;
        }
        for (int i = 0; i < CATEGORIAS_PADRAO.size(); i++) {
            if (CATEGORIAS_PADRAO.get(i).equalsIgnoreCase(categoria.getNomeCategoria())) {
                return i;
            }
        }
        return CATEGORIAS_PADRAO.size();
    }

    private BigDecimal normalizarMoeda(BigDecimal valor) {
        if (valor == null) {
            return BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);
        }
        return valor.setScale(2, RoundingMode.HALF_UP);
    }

    private CategoriaResponse toResponse(Categoria categoria) {
        return new CategoriaResponse(
                categoria.getIdCategoria(),
                categoria.getNomeCategoria(),
                normalizarMoeda(categoria.getLimiteMensal()),
                categoria.isPersonalizada());
    }
}