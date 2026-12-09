package com.budgeit.service;

import java.util.Locale;
import java.util.UUID;

import org.springframework.http.HttpStatus;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.authentication.AnonymousAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.budgeit.dto.usuario.AlterarSenhaRequest;
import com.budgeit.dto.usuario.AtualizarPerfilRequest;
import com.budgeit.dto.usuario.UsuarioResponse;
import com.budgeit.entity.Usuario;
import com.budgeit.exception.RegraNegocioException;
import com.budgeit.repository.AporteObjetivoRepository;
import com.budgeit.repository.CategoriaRepository;
import com.budgeit.repository.DependenteRepository;
import com.budgeit.repository.DespesaRepository;
import com.budgeit.repository.ObjetivoRepository;
import com.budgeit.repository.PerfilFinanceiroRepository;
import com.budgeit.repository.RendaRepository;
import com.budgeit.repository.ResumoMensalRepository;
import com.budgeit.repository.TokenEmailRepository;
import com.budgeit.repository.UsuarioRepository;

import jakarta.persistence.EntityNotFoundException;

@Service
public class UsuarioService {

    private static final String MENSAGEM_NAO_AUTENTICADO = "Usuário não autenticado.";
    private static final String MENSAGEM_USUARIO_NAO_ENCONTRADO = "Usuário não encontrado.";
    private static final String MENSAGEM_SENHA_ATUAL_INCORRETA = "Senha atual incorreta";
    private static final String MENSAGEM_CONFIRMACAO_SENHA_DIVERGENTE =
            "A confirmação da nova senha não confere com a nova senha.";

    private final UsuarioRepository usuarioRepository;
    private final DespesaRepository despesaRepository;
    private final RendaRepository rendaRepository;
    private final ObjetivoRepository objetivoRepository;
    private final AporteObjetivoRepository aporteObjetivoRepository;
    private final DependenteRepository dependenteRepository;
    private final CategoriaRepository categoriaRepository;
    private final PerfilFinanceiroRepository perfilFinanceiroRepository;
    private final ResumoMensalRepository resumoMensalRepository;
    private final TokenEmailRepository tokenEmailRepository;
    private final PasswordEncoder passwordEncoder;

    public UsuarioService(
            UsuarioRepository usuarioRepository,
            DespesaRepository despesaRepository,
            RendaRepository rendaRepository,
            ObjetivoRepository objetivoRepository,
            AporteObjetivoRepository aporteObjetivoRepository,
            DependenteRepository dependenteRepository,
            CategoriaRepository categoriaRepository,
            PerfilFinanceiroRepository perfilFinanceiroRepository,
            ResumoMensalRepository resumoMensalRepository,
            TokenEmailRepository tokenEmailRepository,
            PasswordEncoder passwordEncoder) {
        this.usuarioRepository = usuarioRepository;
        this.despesaRepository = despesaRepository;
        this.rendaRepository = rendaRepository;
        this.objetivoRepository = objetivoRepository;
        this.aporteObjetivoRepository = aporteObjetivoRepository;
        this.dependenteRepository = dependenteRepository;
        this.categoriaRepository = categoriaRepository;
        this.perfilFinanceiroRepository = perfilFinanceiroRepository;
        this.resumoMensalRepository = resumoMensalRepository;
        this.tokenEmailRepository = tokenEmailRepository;
        this.passwordEncoder = passwordEncoder;
    }

    public Usuario obterUsuarioAutenticado() {
        Authentication autenticacao = SecurityContextHolder.getContext().getAuthentication();
        if (autenticacao == null
                || !autenticacao.isAuthenticated()
                || autenticacao instanceof AnonymousAuthenticationToken
                || autenticacao.getName() == null
                || autenticacao.getName().isBlank()) {
            throw new AccessDeniedException(MENSAGEM_NAO_AUTENTICADO);
        }

        String emailAutenticado = autenticacao.getName().trim().toLowerCase(Locale.ROOT);
        return usuarioRepository.findByEmailDoUsuario(emailAutenticado)
                .orElseThrow(() -> new EntityNotFoundException(MENSAGEM_USUARIO_NAO_ENCONTRADO));
    }

    @Transactional(readOnly = true)
    public UsuarioResponse obterMeuPerfil() {
        return toUsuarioResponse(obterUsuarioAutenticado());
    }

    @Transactional
    public UsuarioResponse atualizarMeuPerfil(AtualizarPerfilRequest request) {
        Usuario usuario = obterUsuarioAutenticado();

        usuario.setPrimeiroNomeDoUsuario(request.nomeUsuario().trim());
        usuario.setSobrenomeDoUsuario(request.sobrenomeUsuario().trim());
        usuario.setDataNascimento(request.dataNascimento());
        usuario.setGenero(request.genero());
        usuario.setEstadoCivil(request.estadoCivil());
        usuario.setCelular(normalizarTextoOpcional(request.celular()));
        usuario.setUf(request.uf());
        usuario.setCidade(request.uf() != null ? normalizarTextoOpcional(request.cidade()) : null);

        Usuario usuarioAtualizado = usuarioRepository.save(usuario);
        return toUsuarioResponse(usuarioAtualizado);
    }

    @Transactional
    public void alterarSenha(AlterarSenhaRequest request) {
        Usuario usuario = obterUsuarioAutenticado();

        if (!passwordEncoder.matches(request.senhaAtual(), usuario.getSenhaDoUsuario())) {
            throw new RegraNegocioException(MENSAGEM_SENHA_ATUAL_INCORRETA);
        }

        if (!request.novaSenha().equals(request.confirmacaoNovaSenha())) {
            throw new RegraNegocioException(MENSAGEM_CONFIRMACAO_SENHA_DIVERGENTE, HttpStatus.BAD_REQUEST);
        }

        usuario.setSenhaDoUsuario(passwordEncoder.encode(request.novaSenha()));
        usuarioRepository.save(usuario);
    }

    @Transactional
    public void excluirMinhaConta() {
        Usuario usuario = obterUsuarioAutenticado();
        UUID usuarioId = usuario.getUsuarioId();

        // Ordem respeita dependências de chave estrangeira antes de remover o usuário
        despesaRepository.deleteAllByUsuarioUsuarioId(usuarioId);
        rendaRepository.deleteAllByUsuarioUsuarioId(usuarioId);
        aporteObjetivoRepository.deleteAllByUsuarioUsuarioId(usuarioId);
        objetivoRepository.deleteAllByUsuarioUsuarioId(usuarioId);
        dependenteRepository.deleteAllByUsuarioUsuarioId(usuarioId);
        categoriaRepository.deleteAllByUsuarioUsuarioId(usuarioId);
        perfilFinanceiroRepository.deleteByUsuarioUsuarioId(usuarioId);
        tokenEmailRepository.deleteAllByUsuarioUsuarioId(usuarioId);
        resumoMensalRepository.deleteAllByUsuarioUsuarioId(usuarioId);
        usuarioRepository.delete(usuario);

        SecurityContextHolder.clearContext();
    }

    public static UsuarioResponse toUsuarioResponse(Usuario usuario) {
        return new UsuarioResponse(
                usuario.getUsuarioId(),
                usuario.getPrimeiroNomeDoUsuario(),
                usuario.getSobrenomeDoUsuario(),
                usuario.getEmailDoUsuario(),
                usuario.isEmailVerificado(),
                usuario.getDataCriacao(),
                usuario.getDataNascimento(),
                usuario.getGenero(),
                usuario.getEstadoCivil(),
                usuario.getCelular(),
                usuario.getUf(),
                usuario.getCidade(),
                usuario.isOnboardingConcluido());
    }

    private String normalizarTextoOpcional(String valor) {
        if (valor == null) {
            return null;
        }
        String limpo = valor.trim();
        return limpo.isEmpty() ? null : limpo;
    }
}
