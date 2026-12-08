package com.budgeit.entity;

import java.util.UUID;

import com.budgeit.enums.EstadoCivil;
import com.budgeit.enums.Uf;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "tb_usuario")
public class Usuario {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID usuarioId;

    @Column(length = 100)
    private String primeiroNomeDoUsuario;

    @Column(length = 100)
    private String sobrenomeDoUsuario;

    @Column(nullable = false, unique = true, length = 150)
    private String emailDoUsuario;

    @Column(nullable = false)
    private String senhaDoUsuario;

    private boolean emailVerificado;

    @Enumerated(EnumType.STRING)
    private EstadoCivil estadoCivil;

    @Column(length = 20)
    private String celular;

    @Enumerated(EnumType.STRING)
    private Uf uf;

    @Column(length = 100)
    private String cidade;

    @Column(nullable = false)
    private boolean onboardingConcluido;

    public Usuario() {
    }

    public Usuario(
            UUID usuarioId,
            String primeiroNomeDoUsuario,
            String sobrenomeDoUsuario,
            String emailDoUsuario,
            String senhaDoUsuario,
            boolean emailVerificado) {
        this.usuarioId = usuarioId;
        this.primeiroNomeDoUsuario = primeiroNomeDoUsuario;
        this.sobrenomeDoUsuario = sobrenomeDoUsuario;
        this.emailDoUsuario = emailDoUsuario;
        this.senhaDoUsuario = senhaDoUsuario;
        this.emailVerificado = emailVerificado;
    }

    public UUID getUsuarioId() {
        return usuarioId;
    }

    public void setUsuarioId(UUID usuarioId) {
        this.usuarioId = usuarioId;
    }

    public String getPrimeiroNomeDoUsuario() {
        return primeiroNomeDoUsuario;
    }

    public void setPrimeiroNomeDoUsuario(String primeiroNomeDoUsuario) {
        this.primeiroNomeDoUsuario = primeiroNomeDoUsuario;
    }

    public String getSobrenomeDoUsuario() {
        return sobrenomeDoUsuario;
    }

    public void setSobrenomeDoUsuario(String sobrenomeDoUsuario) {
        this.sobrenomeDoUsuario = sobrenomeDoUsuario;
    }

    public String getEmailDoUsuario() {
        return emailDoUsuario;
    }

    public void setEmailDoUsuario(String emailDoUsuario) {
        this.emailDoUsuario = emailDoUsuario;
    }

    public String getSenhaDoUsuario() {
        return senhaDoUsuario;
    }

    public void setSenhaDoUsuario(String senhaDoUsuario) {
        this.senhaDoUsuario = senhaDoUsuario;
    }

    public boolean isEmailVerificado() {
        return emailVerificado;
    }

    public void setEmailVerificado(boolean emailVerificado) {
        this.emailVerificado = emailVerificado;
    }

    public EstadoCivil getEstadoCivil() {
        return estadoCivil;
    }

    public void setEstadoCivil(EstadoCivil estadoCivil) {
        this.estadoCivil = estadoCivil;
    }

    public String getCelular() {
        return celular;
    }

    public void setCelular(String celular) {
        this.celular = celular;
    }

    public Uf getUf() {
        return uf;
    }

    public void setUf(Uf uf) {
        this.uf = uf;
    }

    public String getCidade() {
        return cidade;
    }

    public void setCidade(String cidade) {
        this.cidade = cidade;
    }

    public boolean isOnboardingConcluido() {
        return onboardingConcluido;
    }

    public void setOnboardingConcluido(boolean onboardingConcluido) {
        this.onboardingConcluido = onboardingConcluido;
    }

    @Override
    public int hashCode() {
        final int prime = 31;
        int result = 1;
        result = prime * result + ((usuarioId == null) ? 0 : usuarioId.hashCode());
        return result;
    }

    @Override
    public boolean equals(Object obj) {
        if (this == obj) {
            return true;
        }
        if (obj == null || getClass() != obj.getClass()) {
            return false;
        }
        Usuario other = (Usuario) obj;
        if (usuarioId == null) {
            return other.usuarioId == null;
        }
        return usuarioId.equals(other.usuarioId);
    }
}
