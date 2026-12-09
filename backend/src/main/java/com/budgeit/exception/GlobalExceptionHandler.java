package com.budgeit.exception;

import java.util.List;
import java.util.NoSuchElementException;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.validation.FieldError;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

import jakarta.validation.ConstraintViolationException;
import jakarta.persistence.EntityNotFoundException;
import jakarta.servlet.http.HttpServletRequest;

@RestControllerAdvice
public class GlobalExceptionHandler {

    private static final Logger LOGGER = LoggerFactory.getLogger(GlobalExceptionHandler.class);

    private static final String MENSAGEM_VALIDACAO = "Erro de validação nos dados informados.";
    private static final String MENSAGEM_CREDENCIAIS_INVALIDAS = "E-mail ou senha incorretos";
    private static final String MENSAGEM_ACESSO_NEGADO = "Acesso negado.";
    private static final String MENSAGEM_NAO_ENCONTRADO = "Recurso não encontrado.";
    private static final String MENSAGEM_ERRO_INTERNO = "Ocorreu um erro interno inesperado. Tente novamente mais tarde.";

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<ApiErrorResponse> tratarValidacao(
            MethodArgumentNotValidException ex,
            HttpServletRequest request) {

        List<ApiErrorResponse.CampoErro> errosCampos = ex.getBindingResult()
                .getFieldErrors()
                .stream()
                .map(this::converterErroCampo)
                .toList();

        ApiErrorResponse resposta = ApiErrorResponse.ofValidation(
                HttpStatus.BAD_REQUEST,
                MENSAGEM_VALIDACAO,
                request.getRequestURI(),
                errosCampos);
        return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(resposta);
    }

    @ExceptionHandler(BadCredentialsException.class)
    public ResponseEntity<ApiErrorResponse> tratarCredenciaisInvalidas(
            BadCredentialsException ex,
            HttpServletRequest request) {

        ApiErrorResponse resposta = ApiErrorResponse.of(
                HttpStatus.UNAUTHORIZED,
                MENSAGEM_CREDENCIAIS_INVALIDAS,
                request.getRequestURI());
        return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(resposta);
    }

    @ExceptionHandler(AccessDeniedException.class)
    public ResponseEntity<ApiErrorResponse> tratarAcessoNegado(
            AccessDeniedException ex,
            HttpServletRequest request) {

        ApiErrorResponse resposta = ApiErrorResponse.of(
                HttpStatus.FORBIDDEN,
                MENSAGEM_ACESSO_NEGADO,
                request.getRequestURI());
        return ResponseEntity.status(HttpStatus.FORBIDDEN).body(resposta);
    }

    @ExceptionHandler({ EntityNotFoundException.class, NoSuchElementException.class })
    public ResponseEntity<ApiErrorResponse> tratarRecursoNaoEncontrado(
            RuntimeException ex,
            HttpServletRequest request) {

        String mensagem = resolverMensagem(ex.getMessage(), MENSAGEM_NAO_ENCONTRADO);
        ApiErrorResponse resposta = ApiErrorResponse.of(
                HttpStatus.NOT_FOUND,
                mensagem,
                request.getRequestURI());
        return ResponseEntity.status(HttpStatus.NOT_FOUND).body(resposta);
    }

    @ExceptionHandler(RegraNegocioException.class)
    public ResponseEntity<ApiErrorResponse> tratarRegraNegocio(
            RegraNegocioException ex,
            HttpServletRequest request) {

        HttpStatus status = ex.getStatus();
        ApiErrorResponse resposta = ApiErrorResponse.of(
                status,
                ex.getMessage(),
                request.getRequestURI());
        return ResponseEntity.status(status).body(resposta);
    }

    @ExceptionHandler(Exception.class)
    public ResponseEntity<ApiErrorResponse> tratarErroGenerico(
            Exception ex,
            HttpServletRequest request) {

        LOGGER.error("Erro inesperado ao processar requisição em {}", request.getRequestURI(), ex);
        ApiErrorResponse resposta = ApiErrorResponse.of(
                HttpStatus.INTERNAL_SERVER_ERROR,
                MENSAGEM_ERRO_INTERNO,
                request.getRequestURI());
        return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(resposta);
    }

    private ApiErrorResponse.CampoErro converterErroCampo(FieldError fieldError) {
        String mensagem = resolverMensagem(fieldError.getDefaultMessage(), "Valor inválido.");
        return new ApiErrorResponse.CampoErro(fieldError.getField(), mensagem);
    }

    private String resolverMensagem(String mensagemOriginal, String fallback) {
        if (mensagemOriginal == null || mensagemOriginal.isBlank()) {
            return fallback;
        }
        return mensagemOriginal;
    }

    @ExceptionHandler(ConstraintViolationException.class)
    public ResponseEntity<ApiErrorResponse> tratarViolacaoRestricao(
        ConstraintViolationException ex,
        HttpServletRequest request) {

        List<ApiErrorResponse.CampoErro> errosCampos = ex.getConstraintViolations()
            .stream()
            .map(violacao -> new ApiErrorResponse.CampoErro(
                    violacao.getPropertyPath().toString(),
                    resolverMensagem(violacao.getMessage(), "Valor inválido.")))
            .toList();

            ApiErrorResponse resposta = ApiErrorResponse.ofValidation(
            HttpStatus.BAD_REQUEST,
            MENSAGEM_VALIDACAO,
            request.getRequestURI(),
            errosCampos);
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(resposta);
    }
}
