package com.budgeit.security;

import java.nio.charset.StandardCharsets;
import java.util.Date;
import java.util.UUID;

import javax.crypto.SecretKey;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.JwtException;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;

@Service
public class JwtTokenService {

    private static final String CLAIM_ID_USUARIO = "idUsuario";

    private final SecretKey chaveSecreta;
    private final long expiracaoMs;

    public JwtTokenService(
            @Value("${budgeit.jwt.secret}") String secret,
            @Value("${budgeit.jwt.expiration-ms}") long expiracaoMs) {
        if (secret == null || secret.isBlank()) {
            throw new IllegalArgumentException("A chave secreta JWT não pode ser vazia.");
        }
        if (expiracaoMs <= 0) {
            throw new IllegalArgumentException("O tempo de expiração JWT deve ser positivo.");
        }
        this.chaveSecreta = Keys.hmacShaKeyFor(secret.getBytes(StandardCharsets.UTF_8));
        this.expiracaoMs = expiracaoMs;
    }

    public String gerarToken(String email, Long idUsuario) {
        return construirToken(email, idUsuario);
    }

    public String gerarToken(String email, UUID idUsuario) {
        return construirToken(email, idUsuario != null ? idUsuario.toString() : null);
    }

    public String extrairEmail(String token) {
        return extrairClaims(token).getSubject();
    }

    public Long extrairIdUsuario(String token) {
        Object valorClaim = extrairClaims(token).get(CLAIM_ID_USUARIO);
        if (valorClaim == null) {
            return null;
        }
        if (valorClaim instanceof Number numero) {
            return numero.longValue();
        }
        return Long.valueOf(valorClaim.toString());
    }

    public UUID extrairIdUsuarioUuid(String token) {
        Object valorClaim = extrairClaims(token).get(CLAIM_ID_USUARIO);
        if (valorClaim == null) {
            return null;
        }
        return UUID.fromString(valorClaim.toString());
    }

    public boolean isTokenValido(String token) {
        if (token == null || token.isBlank()) {
            return false;
        }
        try {
            Claims claims = extrairClaims(token);
            Date expiracao = claims.getExpiration();
            return claims.getSubject() != null
                    && !claims.getSubject().isBlank()
                    && expiracao != null
                    && expiracao.after(new Date());
        } catch (JwtException | IllegalArgumentException ex) {
            return false;
        }
    }

    private String construirToken(String email, Object idUsuario) {
        if (email == null || email.isBlank()) {
            throw new IllegalArgumentException("O e-mail do usuário é obrigatório para gerar o token JWT.");
        }

        Date emitidoEm = new Date();
        Date expiraEm = new Date(emitidoEm.getTime() + expiracaoMs);

        return Jwts.builder()
                .subject(email)
                .claim(CLAIM_ID_USUARIO, idUsuario)
                .issuedAt(emitidoEm)
                .expiration(expiraEm)
                .signWith(chaveSecreta, Jwts.SIG.HS256)
                .compact();
    }

    private Claims extrairClaims(String token) {
        return Jwts.parser()
                .verifyWith(chaveSecreta)
                .build()
                .parseSignedClaims(token)
                .getPayload();
    }
}
