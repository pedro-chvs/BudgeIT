package com.budgeit.exception;

import java.time.Instant;
import java.util.Collections;
import java.util.List;

import org.springframework.http.HttpStatus;

public record ApiErrorResponse(
        Instant timestamp,
        int status,
        String erro,
        String mensagem,
        String caminho,
        List<CampoErro> errosCampos) {

    public ApiErrorResponse {
        errosCampos = errosCampos == null ? Collections.emptyList() : List.copyOf(errosCampos);
    }

    public static ApiErrorResponse of(HttpStatus status, String mensagem, String caminho) {
        return new ApiErrorResponse(
                Instant.now(),
                status.value(),
                status.getReasonPhrase(),
                mensagem,
                caminho,
                Collections.emptyList());
    }

    public static ApiErrorResponse ofValidation(
            HttpStatus status,
            String mensagem,
            String caminho,
            List<CampoErro> errosCampos) {
        return new ApiErrorResponse(
                Instant.now(),
                status.value(),
                status.getReasonPhrase(),
                mensagem,
                caminho,
                errosCampos);
    }

    public record CampoErro(String campo, String mensagem) {
    }
}
