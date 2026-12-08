package com.budgeit.entity;

import java.time.LocalDateTime;
import java.util.Objects;
import java.util.UUID;

import com.budgeit.enums.TipoToken;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;

@Entity
@Table(name = "tb_token_email")
public class TokenEmail {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID idToken;

    @Column(nullable = false, length = 150)
    private String valorToken;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    private TipoToken tipoToken;

    @Column(nullable = false)
    private LocalDateTime expiraEm;

    @Column(nullable = false)
    private int tentativasErradas;

    @Column(nullable = false)
    private boolean usado;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "usuario_id", nullable = false)
    private Usuario usuario;

    public TokenEmail() {
    }

    public TokenEmail(
            String valorToken,
            TipoToken tipoToken,
            LocalDateTime expiraEm,
            Usuario usuario) {
        this.valorToken = valorToken;
        this.tipoToken = tipoToken;
        this.expiraEm = expiraEm;
        this.tentativasErradas = 0;
        this.usado = false;
        this.usuario = usuario;
    }

    public UUID getIdToken() {
        return idToken;
    }

    public void setIdToken(UUID idToken) {
        this.idToken = idToken;
    }

    public String getValorToken() {
        return valorToken;
    }

    public void setValorToken(String valorToken) {
        this.valorToken = valorToken;
    }

    public TipoToken getTipoToken() {
        return tipoToken;
    }

    public void setTipoToken(TipoToken tipoToken) {
        this.tipoToken = tipoToken;
    }

    public LocalDateTime getExpiraEm() {
        return expiraEm;
    }

    public void setExpiraEm(LocalDateTime expiraEm) {
        this.expiraEm = expiraEm;
    }

    public int getTentativasErradas() {
        return tentativasErradas;
    }

    public void setTentativasErradas(int tentativasErradas) {
        this.tentativasErradas = tentativasErradas;
    }

    public boolean isUsado() {
        return usado;
    }

    public void setUsado(boolean usado) {
        this.usado = usado;
    }

    public Usuario getUsuario() {
        return usuario;
    }

    public void setUsuario(Usuario usuario) {
        this.usuario = usuario;
    }

    public boolean isExpirado(LocalDateTime referencia) {
        return expiraEm == null || expiraEm.isBefore(referencia);
    }

    public void registrarTentativaInvalida(int maxTentativas) {
        this.tentativasErradas++;
        if (this.tentativasErradas >= maxTentativas) {
            this.usado = true;
        }
    }

    @Override
    public int hashCode() {
        return Objects.hashCode(idToken);
    }

    @Override
    public boolean equals(Object obj) {
        if (this == obj) {
            return true;
        }
        if (!(obj instanceof TokenEmail other)) {
            return false;
        }
        return Objects.equals(idToken, other.idToken);
    }
}
