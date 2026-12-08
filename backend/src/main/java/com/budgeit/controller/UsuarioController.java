package com.budgeit.controller;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.budgeit.dto.auth.AuthMensagemResponse;
import com.budgeit.dto.usuario.AlterarSenhaRequest;
import com.budgeit.dto.usuario.AtualizarPerfilRequest;
import com.budgeit.dto.usuario.UsuarioResponse;
import com.budgeit.service.UsuarioService;

import jakarta.validation.Valid;

@RestController
@CrossOrigin
@RequestMapping("/api/usuarios")
public class UsuarioController {

    private static final String MENSAGEM_SENHA_ALTERADA = "Senha alterada com sucesso.";

    private final UsuarioService usuarioService;

    public UsuarioController(UsuarioService usuarioService) {
        this.usuarioService = usuarioService;
    }

    @GetMapping("/me")
    public ResponseEntity<UsuarioResponse> obterMeuPerfil() {
        return ResponseEntity.ok(usuarioService.obterMeuPerfil());
    }

    @PutMapping("/me")
    public ResponseEntity<UsuarioResponse> atualizarMeuPerfil(
            @Valid @RequestBody AtualizarPerfilRequest request) {
        return ResponseEntity.ok(usuarioService.atualizarMeuPerfil(request));
    }

    @PutMapping("/me/senha")
    public ResponseEntity<AuthMensagemResponse> alterarSenha(
            @Valid @RequestBody AlterarSenhaRequest request) {
        usuarioService.alterarSenha(request);
        return ResponseEntity.ok(new AuthMensagemResponse(MENSAGEM_SENHA_ALTERADA));
    }

    @DeleteMapping("/me")
    public ResponseEntity<Void> excluirMinhaConta() {
        usuarioService.excluirMinhaConta();
        return ResponseEntity.noContent().build();
    }
}
