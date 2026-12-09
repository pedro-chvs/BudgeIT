package com.budgeit.service;

import java.math.BigDecimal;
import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Locale;
import java.util.UUID;

import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.budgeit.dto.auth.AuthMensagemResponse;
import com.budgeit.dto.auth.CadastroEtapa1Request;
import com.budgeit.dto.auth.CadastroEtapa1Response;
import com.budgeit.dto.auth.CadastroEtapa2Request;
import com.budgeit.dto.auth.CadastroEtapa2Response;
import com.budgeit.dto.auth.ConfirmarEmailRequest;
import com.budgeit.dto.auth.ConfirmarEmailResponse;
import com.budgeit.dto.auth.EsqueciSenhaRequest;
import com.budgeit.dto.auth.LoginRequest;
import com.budgeit.dto.auth.LoginResponse;
import com.budgeit.dto.auth.RedefinirSenhaRequest;
import com.budgeit.dto.auth.ReenviarCodigoRequest;
import com.budgeit.entity.Categoria;
import com.budgeit.entity.TokenEmail;
import com.budgeit.entity.Usuario;
import com.budgeit.enums.TipoToken;
import com.budgeit.exception.RegraNegocioException;
import com.budgeit.repository.CategoriaRepository;
import com.budgeit.repository.TokenEmailRepository;
import com.budgeit.repository.UsuarioRepository;
import com.budgeit.security.JwtTokenService;

@Service
public class AuthService {

    private static final String TIPO_TOKEN_BEARER = "Bearer";
    private static final int LIMITE_SUPERIOR_CODIGO = 1_000_000;
    private static final int MAX_TENTATIVAS_CODIGO = 5;
    private static final long VALIDADE_CODIGO_ATIVACAO_HORAS = 24L;
    private static final long VALIDADE_TOKEN_REDEFINICAO_HORAS = 1L;
    private static final List<String> CATEGORIAS_PADRAO = List.of(
            "Moradia",
            "Alimentação",
            "Transporte",
            "Saúde",
            "Educação",
            "Lazer");

    private static final String MENSAGEM_CREDENCIAIS_INVALIDAS = "E-mail ou senha incorretos";
    private static final String MENSAGEM_EMAIL_JA_CADASTRADO = "E-mail já cadastrado";
    private static final String MENSAGEM_EMAIL_NAO_CONFIRMADO =
            "Confirme seu e-mail antes de acessar ou concluir o cadastro.";
    private static final String MENSAGEM_CADASTRO_INCOMPLETO =
            "Cadastro incompleto. Conclua a etapa final antes de acessar sua conta.";
    private static final String MENSAGEM_CADASTRO_NAO_ENCONTRADO =
            "Cadastro não encontrado para o e-mail informado.";
    private static final String MENSAGEM_EMAIL_JA_CONFIRMADO = "Este e-mail já foi confirmado.";
    private static final String MENSAGEM_CODIGO_ENVIADO =
            "Código de ativação enviado para o e-mail informado.";
    private static final String MENSAGEM_NOVO_CODIGO_ENVIADO =
            "Novo código de ativação enviado. O código anterior foi invalidado.";
    private static final String MENSAGEM_CODIGO_INVALIDO_OU_EXPIRADO =
            "Código de verificação inválido ou expirado";
    private static final String MENSAGEM_CODIGO_INVALIDADO_TENTATIVAS =
            "Código invalidado após 5 tentativas incorretas. Solicite um novo código.";
    private static final String MENSAGEM_EMAIL_CONFIRMADO = "E-mail confirmado com sucesso.";
    private static final String MENSAGEM_TOKEN_CADASTRO_INVALIDO =
            "Token de cadastro inválido ou expirado.";
    private static final String MENSAGEM_CADASTRO_CONCLUIDO = "Conta criada com sucesso.";
    private static final String MENSAGEM_RECUPERACAO_NEUTRA =
            "Se o e-mail informado estiver cadastrado, enviaremos as instruções para redefinir sua senha.";
    private static final String MENSAGEM_CONFIRMACAO_SENHA_DIVERGENTE =
            "A confirmação da senha não confere com a nova senha.";
    private static final String MENSAGEM_LINK_EXPIRADO = "Link expirado ou inválido.";
    private static final String MENSAGEM_SENHA_REDEFINIDA = "Senha redefinida com sucesso.";

    private final UsuarioRepository usuarioRepository;
    private final TokenEmailRepository tokenEmailRepository;
    private final CategoriaRepository categoriaRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtTokenService jwtTokenService;
    private final EmailService emailService;
    private final SecureRandom secureRandom = new SecureRandom();

    public AuthService(
            UsuarioRepository usuarioRepository,
            TokenEmailRepository tokenEmailRepository,
            CategoriaRepository categoriaRepository,
            PasswordEncoder passwordEncoder,
            JwtTokenService jwtTokenService,
            EmailService emailService) {
        this.usuarioRepository = usuarioRepository;
        this.tokenEmailRepository = tokenEmailRepository;
        this.categoriaRepository = categoriaRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtTokenService = jwtTokenService;
        this.emailService = emailService;
    }

    @Transactional(readOnly = true)
    public LoginResponse login(LoginRequest request) {
        String emailNormalizado = normalizarEmail(request.email());

        Usuario usuario = usuarioRepository.findByEmailDoUsuario(emailNormalizado)
                .orElseThrow(() -> new BadCredentialsException(MENSAGEM_CREDENCIAIS_INVALIDAS));

        if (!passwordEncoder.matches(request.senha(), usuario.getSenhaDoUsuario())) {
            throw new BadCredentialsException(MENSAGEM_CREDENCIAIS_INVALIDAS);
        }

        if (!usuario.isEmailVerificado()) {
            throw new RegraNegocioException(MENSAGEM_EMAIL_NAO_CONFIRMADO, HttpStatus.FORBIDDEN);
        }

        if (!usuario.isCadastroCompleto()) {
            throw new RegraNegocioException(MENSAGEM_CADASTRO_INCOMPLETO, HttpStatus.FORBIDDEN);
        }

        String token = jwtTokenService.gerarToken(usuario.getEmailDoUsuario(), usuario.getUsuarioId());
        return new LoginResponse(
                token,
                TIPO_TOKEN_BEARER,
                jwtTokenService.getExpiracaoMs(),
                UsuarioService.toUsuarioResponse(usuario));
    }

    @Transactional
    public CadastroEtapa1Response iniciarCadastro(CadastroEtapa1Request request) {
        String emailNormalizado = normalizarEmail(request.email());
        Usuario usuario = usuarioRepository.findByEmailDoUsuario(emailNormalizado).orElse(null);

        if (usuario != null && usuario.isCadastroCompleto()) {
            throw new RegraNegocioException(MENSAGEM_EMAIL_JA_CADASTRADO, HttpStatus.CONFLICT);
        }

        if (usuario == null) {
            usuario = new Usuario();
            usuario.setEmailDoUsuario(emailNormalizado);
        }

        usuario.setSenhaDoUsuario(passwordEncoder.encode(request.senha()));
        usuario.setEmailVerificado(false);
        Usuario usuarioSalvo = usuarioRepository.save(usuario);

        invalidarTokensAtivos(usuarioSalvo.getUsuarioId(), TipoToken.CONFIRMACAO_EMAIL);
        emitirNovoTokenEmail(
                usuarioSalvo,
                TipoToken.CONFIRMACAO_EMAIL,
                gerarCodigoVerificacao(),
                VALIDADE_CODIGO_ATIVACAO_HORAS);

        return new CadastroEtapa1Response(emailNormalizado, MENSAGEM_CODIGO_ENVIADO);
    }

    // Não reverte a transação em RegraNegocioException para persistir o contador de tentativas inválidas (RF13)
    @Transactional(noRollbackFor = RegraNegocioException.class)
    public ConfirmarEmailResponse confirmarEmail(ConfirmarEmailRequest request) {
        String emailNormalizado = normalizarEmail(request.email());
        String codigoInformado = request.codigo().trim();

        Usuario usuario = usuarioRepository.findByEmailDoUsuario(emailNormalizado)
                .orElseThrow(() -> new RegraNegocioException(
                        MENSAGEM_CODIGO_INVALIDO_OU_EXPIRADO, HttpStatus.BAD_REQUEST));

        if (usuario.isCadastroCompleto()) {
            throw new RegraNegocioException(MENSAGEM_EMAIL_JA_CADASTRADO, HttpStatus.CONFLICT);
        }

        TokenEmail token = tokenEmailRepository
                .findFirstByUsuarioUsuarioIdAndTipoTokenAndUsadoFalseOrderByExpiraEmDesc(
                        usuario.getUsuarioId(),
                        TipoToken.CONFIRMACAO_EMAIL)
                .orElseThrow(() -> new RegraNegocioException(
                        MENSAGEM_CODIGO_INVALIDO_OU_EXPIRADO, HttpStatus.BAD_REQUEST));

        if (token.isExpirado(LocalDateTime.now())) {
            token.setUsado(true);
            tokenEmailRepository.save(token);
            throw new RegraNegocioException(MENSAGEM_CODIGO_INVALIDO_OU_EXPIRADO, HttpStatus.GONE);
        }

        if (token.getTentativasErradas() >= MAX_TENTATIVAS_CODIGO) {
            token.setUsado(true);
            tokenEmailRepository.save(token);
            throw new RegraNegocioException(MENSAGEM_CODIGO_INVALIDADO_TENTATIVAS, HttpStatus.BAD_REQUEST);
        }

        if (!token.getValorToken().equals(codigoInformado)) {
            token.registrarTentativaInvalida(MAX_TENTATIVAS_CODIGO);
            tokenEmailRepository.save(token);
            String mensagem = token.isUsado()
                    ? MENSAGEM_CODIGO_INVALIDADO_TENTATIVAS
                    : MENSAGEM_CODIGO_INVALIDO_OU_EXPIRADO;
            throw new RegraNegocioException(mensagem, HttpStatus.BAD_REQUEST);
        }

        token.setUsado(true);
        tokenEmailRepository.save(token);

        usuario.setEmailVerificado(true);
        usuarioRepository.save(usuario);

        String tokenCadastro = jwtTokenService.gerarTokenCadastro(
                usuario.getEmailDoUsuario(),
                usuario.getUsuarioId());

        return new ConfirmarEmailResponse(
                emailNormalizado,
                true,
                tokenCadastro,
                MENSAGEM_EMAIL_CONFIRMADO);
    }

    @Transactional
    public AuthMensagemResponse reenviarCodigo(ReenviarCodigoRequest request) {
        String emailNormalizado = normalizarEmail(request.email());

        Usuario usuario = usuarioRepository.findByEmailDoUsuario(emailNormalizado)
                .orElseThrow(() -> new RegraNegocioException(
                        MENSAGEM_CADASTRO_NAO_ENCONTRADO, HttpStatus.NOT_FOUND));

        if (usuario.isEmailVerificado()) {
            throw new RegraNegocioException(MENSAGEM_EMAIL_JA_CONFIRMADO, HttpStatus.CONFLICT);
        }

        invalidarTokensAtivos(usuario.getUsuarioId(), TipoToken.CONFIRMACAO_EMAIL);
        emitirNovoTokenEmail(
                usuario,
                TipoToken.CONFIRMACAO_EMAIL,
                gerarCodigoVerificacao(),
                VALIDADE_CODIGO_ATIVACAO_HORAS);

        return new AuthMensagemResponse(MENSAGEM_NOVO_CODIGO_ENVIADO);
    }

    @Transactional
    public CadastroEtapa2Response concluirCadastro(CadastroEtapa2Request request) {
        String emailNormalizado = normalizarEmail(request.email());

        Usuario usuario = usuarioRepository.findByEmailDoUsuario(emailNormalizado)
                .orElseThrow(() -> new RegraNegocioException(
                        MENSAGEM_CADASTRO_NAO_ENCONTRADO, HttpStatus.NOT_FOUND));

        if (usuario.isCadastroCompleto()) {
            throw new RegraNegocioException(MENSAGEM_EMAIL_JA_CADASTRADO, HttpStatus.CONFLICT);
        }

        if (!usuario.isEmailVerificado()) {
            throw new RegraNegocioException(MENSAGEM_EMAIL_NAO_CONFIRMADO, HttpStatus.FORBIDDEN);
        }

        if (request.tokenCadastro() != null
                && !request.tokenCadastro().isBlank()
                && !jwtTokenService.isTokenCadastroValido(request.tokenCadastro().trim(), emailNormalizado)) {
            throw new RegraNegocioException(MENSAGEM_TOKEN_CADASTRO_INVALIDO, HttpStatus.BAD_REQUEST);
        }

        usuario.setPrimeiroNomeDoUsuario(request.nome().trim());
        usuario.setSobrenomeDoUsuario(request.sobrenome().trim());
        usuario.setDataNascimento(request.dataNascimento());
        usuario.setGenero(request.genero());

        Usuario usuarioSalvo = usuarioRepository.save(usuario);
        criarCategoriasPadrao(usuarioSalvo);

        String tokenAcesso = jwtTokenService.gerarToken(
                usuarioSalvo.getEmailDoUsuario(),
                usuarioSalvo.getUsuarioId());

        return new CadastroEtapa2Response(
                tokenAcesso,
                UsuarioService.toUsuarioResponse(usuarioSalvo),
                MENSAGEM_CADASTRO_CONCLUIDO);
    }

    @Transactional
    public AuthMensagemResponse solicitarRecuperacaoSenha(EsqueciSenhaRequest request) {
        String emailNormalizado = normalizarEmail(request.email());

        usuarioRepository.findByEmailDoUsuario(emailNormalizado)
                .filter(Usuario::isCadastroCompleto)
                .ifPresent(usuario -> {
                    invalidarTokensAtivos(usuario.getUsuarioId(), TipoToken.REDEFINICAO_SENHA);
                    emitirNovoTokenEmail(
                            usuario,
                            TipoToken.REDEFINICAO_SENHA,
                            UUID.randomUUID().toString(),
                            VALIDADE_TOKEN_REDEFINICAO_HORAS);
                });

        return new AuthMensagemResponse(MENSAGEM_RECUPERACAO_NEUTRA);
    }

    @Transactional(noRollbackFor = RegraNegocioException.class)
    public AuthMensagemResponse redefinirSenha(RedefinirSenhaRequest request) {
        if (!request.novaSenha().equals(request.confirmacaoSenha())) {
            throw new RegraNegocioException(MENSAGEM_CONFIRMACAO_SENHA_DIVERGENTE, HttpStatus.BAD_REQUEST);
        }

        TokenEmail token = tokenEmailRepository
                .findByValorTokenAndTipoToken(request.token().trim(), TipoToken.REDEFINICAO_SENHA)
                .orElseThrow(() -> new RegraNegocioException(MENSAGEM_LINK_EXPIRADO, HttpStatus.GONE));

        if (token.isUsado()) {
            throw new RegraNegocioException(MENSAGEM_LINK_EXPIRADO, HttpStatus.GONE);
        }

        if (token.isExpirado(LocalDateTime.now())) {
            token.setUsado(true);
            tokenEmailRepository.save(token);
            throw new RegraNegocioException(MENSAGEM_LINK_EXPIRADO, HttpStatus.GONE);
        }

        Usuario usuario = token.getUsuario();
        usuario.setSenhaDoUsuario(passwordEncoder.encode(request.novaSenha()));
        usuarioRepository.save(usuario);

        token.setUsado(true);
        tokenEmailRepository.save(token);
        invalidarTokensAtivos(usuario.getUsuarioId(), TipoToken.REDEFINICAO_SENHA);

        return new AuthMensagemResponse(MENSAGEM_SENHA_REDEFINIDA);
    }

    private String normalizarEmail(String email) {
        return email.trim().toLowerCase(Locale.ROOT);
    }

    private String gerarCodigoVerificacao() {
        int codigoNumerico = secureRandom.nextInt(LIMITE_SUPERIOR_CODIGO);
        return String.format(Locale.ROOT, "%06d", codigoNumerico);
    }

    private void invalidarTokensAtivos(UUID usuarioId, TipoToken tipoToken) {
        List<TokenEmail> tokensAtivos = tokenEmailRepository
                .findAllByUsuarioUsuarioIdAndTipoTokenAndUsadoFalse(usuarioId, tipoToken);
        if (tokensAtivos.isEmpty()) {
            return;
        }
        tokensAtivos.forEach(token -> token.setUsado(true));
        tokenEmailRepository.saveAll(tokensAtivos);
    }

    private void emitirNovoTokenEmail(
            Usuario usuario,
            TipoToken tipoToken,
            String valorToken,
            long validadeHoras) {
        LocalDateTime expiraEm = LocalDateTime.now().plusHours(validadeHoras);
        TokenEmail novoToken = new TokenEmail(valorToken, tipoToken, expiraEm, usuario);
        tokenEmailRepository.save(novoToken);
        switch (tipoToken) {
            case CONFIRMACAO_EMAIL -> emailService.enviarCodigoConfirmacaoCadastro(
                    usuario.getEmailDoUsuario(), valorToken);
            case REDEFINICAO_SENHA -> emailService.enviarLinkRedefinicaoSenha(
                    usuario.getEmailDoUsuario(), valorToken);
        }
    }

    private void criarCategoriasPadrao(Usuario usuario) {
        for (String nomeCategoria : CATEGORIAS_PADRAO) {
            boolean jaExiste = categoriaRepository.existsByNomeCategoriaIgnoreCaseAndUsuarioUsuarioId(
                    nomeCategoria,
                    usuario.getUsuarioId());
            if (!jaExiste) {
                Categoria categoria = new Categoria(null, nomeCategoria, BigDecimal.ZERO, false, usuario);
                categoriaRepository.save(categoria);
            }
        }
    }
}
