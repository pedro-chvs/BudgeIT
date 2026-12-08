package com.budgeit.service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.Comparator;
import java.util.List;
import java.util.UUID;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.budgeit.dto.dependente.AtualizarDependenteRequest;
import com.budgeit.dto.dependente.CriarDependenteRequest;
import com.budgeit.dto.dependente.DependenteResponse;
import com.budgeit.entity.Dependente;
import com.budgeit.entity.Despesa;
import com.budgeit.entity.Usuario;
import com.budgeit.enums.Genero;
import com.budgeit.enums.GeneroPet;
import com.budgeit.enums.GrauParentesco;
import com.budgeit.enums.TipoAnimal;
import com.budgeit.enums.TipoDependente;
import com.budgeit.exception.RegraNegocioException;
import com.budgeit.repository.DependenteRepository;
import com.budgeit.repository.DespesaRepository;

import jakarta.persistence.EntityNotFoundException;

@Service
public class DependenteService {

    private static final String MENSAGEM_DEPENDENTE_NAO_ENCONTRADO = "Dependente não encontrado.";
    private static final String MENSAGEM_PARENTESCO_OBRIGATORIO =
            "Grau de parentesco é obrigatório para dependente do tipo pessoa.";
    private static final String MENSAGEM_TIPO_ANIMAL_OBRIGATORIO =
            "Tipo de animal é obrigatório para dependente do tipo pet.";

    private final DependenteRepository dependenteRepository;
    private final DespesaRepository despesaRepository;
    private final UsuarioService usuarioService;

    public DependenteService(
            DependenteRepository dependenteRepository,
            DespesaRepository despesaRepository,
            UsuarioService usuarioService) {
        this.dependenteRepository = dependenteRepository;
        this.despesaRepository = despesaRepository;
        this.usuarioService = usuarioService;
    }

    @Transactional(readOnly = true)
    public List<DependenteResponse> listarDoUsuarioAutenticado() {
        Usuario usuario = usuarioService.obterUsuarioAutenticado();
        return dependenteRepository.findAllByUsuarioUsuarioId(usuario.getUsuarioId())
                .stream()
                .sorted(Comparator.comparing(Dependente::getNomeDependente, String.CASE_INSENSITIVE_ORDER))
                .map(this::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public DependenteResponse buscarPorId(UUID idDependente) {
        Usuario usuario = usuarioService.obterUsuarioAutenticado();
        Dependente dependente = buscarEntidadeDoUsuarioOuFalhar(idDependente, usuario.getUsuarioId());
        return toResponse(dependente);
    }

    @Transactional
    public DependenteResponse criar(CriarDependenteRequest request) {
        Usuario usuario = usuarioService.obterUsuarioAutenticado();
        validarCamposPorTipo(request.tipoDependente(), request.grauParentesco(), request.tipoAnimal());

        Dependente dependente = new Dependente();
        aplicarDados(
                dependente,
                request.nomeDependente(),
                request.tipoDependente(),
                request.grauParentesco(),
                request.tipoAnimal(),
                request.genero(),
                request.generoPet(),
                request.gastosFixosMensais());
        dependente.setUsuario(usuario);

        Dependente salvo = dependenteRepository.save(dependente);
        return toResponse(salvo);
    }

    @Transactional
    public DependenteResponse atualizar(UUID idDependente, AtualizarDependenteRequest request) {
        Usuario usuario = usuarioService.obterUsuarioAutenticado();
        Dependente dependente = buscarEntidadeDoUsuarioOuFalhar(idDependente, usuario.getUsuarioId());

        validarCamposPorTipo(request.tipoDependente(), request.grauParentesco(), request.tipoAnimal());

        aplicarDados(
                dependente,
                request.nomeDependente(),
                request.tipoDependente(),
                request.grauParentesco(),
                request.tipoAnimal(),
                request.genero(),
                request.generoPet(),
                request.gastosFixosMensais());

        Dependente atualizado = dependenteRepository.save(dependente);
        return toResponse(atualizado);
    }

    @Transactional
    public void excluir(UUID idDependente) {
        Usuario usuario = usuarioService.obterUsuarioAutenticado();
        UUID usuarioId = usuario.getUsuarioId();
        Dependente dependente = buscarEntidadeDoUsuarioOuFalhar(idDependente, usuarioId);

        // Desvincula despesas associadas para preservar o histórico financeiro e respeitar a FK
        List<Despesa> despesasVinculadas = despesaRepository
                .findAllByUsuarioUsuarioIdAndDependenteIdDependente(usuarioId, idDependente);
        if (!despesasVinculadas.isEmpty()) {
            despesasVinculadas.forEach(despesa -> despesa.setDependente(null));
            despesaRepository.saveAll(despesasVinculadas);
        }

        dependenteRepository.delete(dependente);
    }

    private Dependente buscarEntidadeDoUsuarioOuFalhar(UUID idDependente, UUID usuarioId) {
        return dependenteRepository.findByIdDependenteAndUsuarioUsuarioId(idDependente, usuarioId)
                .orElseThrow(() -> new EntityNotFoundException(MENSAGEM_DEPENDENTE_NAO_ENCONTRADO));
    }

    private void validarCamposPorTipo(
            TipoDependente tipoDependente,
            GrauParentesco grauParentesco,
            TipoAnimal tipoAnimal) {
        if (tipoDependente == TipoDependente.PESSOA && grauParentesco == null) {
            throw new RegraNegocioException(MENSAGEM_PARENTESCO_OBRIGATORIO, HttpStatus.UNPROCESSABLE_CONTENT);
        }
        if (tipoDependente == TipoDependente.PET && tipoAnimal == null) {
            throw new RegraNegocioException(MENSAGEM_TIPO_ANIMAL_OBRIGATORIO, HttpStatus.UNPROCESSABLE_CONTENT);
        }
    }

    private void aplicarDados(
            Dependente dependente,
            String nomeDependente,
            TipoDependente tipoDependente,
            GrauParentesco grauParentesco,
            TipoAnimal tipoAnimal,
            Genero genero,
            GeneroPet generoPet,
            BigDecimal gastosFixosMensais) {
        boolean isPessoa = tipoDependente == TipoDependente.PESSOA;
        dependente.setNomeDependente(nomeDependente.trim());
        dependente.setTipoDependente(tipoDependente);
        dependente.setGrauParentesco(isPessoa ? grauParentesco : null);
        dependente.setGenero(isPessoa ? genero : null);
        dependente.setTipoAnimal(!isPessoa ? tipoAnimal : null);
        dependente.setGeneroPet(!isPessoa ? generoPet : null);
        dependente.setGastosFixosMensais(normalizarMoeda(gastosFixosMensais));
    }

    private BigDecimal normalizarMoeda(BigDecimal valor) {
        if (valor == null) {
            return BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);
        }
        return valor.setScale(2, RoundingMode.HALF_UP);
    }

    private DependenteResponse toResponse(Dependente dependente) {
        return new DependenteResponse(
                dependente.getIdDependente(),
                dependente.getNomeDependente(),
                dependente.getTipoDependente(),
                dependente.getGrauParentesco(),
                dependente.getTipoAnimal(),
                dependente.getGenero(),
                dependente.getGeneroPet(),
                normalizarMoeda(dependente.getGastosFixosMensais()));
    }
}