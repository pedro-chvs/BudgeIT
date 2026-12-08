package com.budgeit.controller;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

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
import com.budgeit.service.AuthService;

import jakarta.validation.Valid;

@RestController
@CrossOrigin
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthService authService;

    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    @PostMapping("/login")
    public ResponseEntity<LoginResponse> login(@Valid @RequestBody LoginRequest request) {
        return ResponseEntity.ok(authService.login(request));
    }

    @PostMapping("/cadastro/etapa-1")
    public ResponseEntity<CadastroEtapa1Response> cadastrarEtapa1(
            @Valid @RequestBody CadastroEtapa1Request request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(authService.iniciarCadastro(request));
    }

    @PostMapping("/cadastro/confirmar-email")
    public ResponseEntity<ConfirmarEmailResponse> confirmarEmail(
            @Valid @RequestBody ConfirmarEmailRequest request) {
        return ResponseEntity.ok(authService.confirmarEmail(request));
    }

    @PostMapping("/cadastro/reenviar-codigo")
    public ResponseEntity<AuthMensagemResponse> reenviarCodigo(
            @Valid @RequestBody ReenviarCodigoRequest request) {
        return ResponseEntity.ok(authService.reenviarCodigo(request));
    }

    @PostMapping("/cadastro/etapa-2")
    public ResponseEntity<CadastroEtapa2Response> cadastrarEtapa2(
            @Valid @RequestBody CadastroEtapa2Request request) {
        return ResponseEntity.ok(authService.concluirCadastro(request));
    }

    @PostMapping("/esqueci-senha")
    public ResponseEntity<AuthMensagemResponse> esqueciSenha(
            @Valid @RequestBody EsqueciSenhaRequest request) {
        return ResponseEntity.ok(authService.solicitarRecuperacaoSenha(request));
    }

    @PostMapping("/redefinir-senha")
    public ResponseEntity<AuthMensagemResponse> redefinirSenha(
            @Valid @RequestBody RedefinirSenhaRequest request) {
        return ResponseEntity.ok(authService.redefinirSenha(request));
    }
}
