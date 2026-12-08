package com.budgeit.entity;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.Objects;
import java.util.UUID;

import com.budgeit.enums.EstadoCivil;
import com.budgeit.enums.Genero;
import com.budgeit.enums.Uf;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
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

    @Column
    private LocalDate dataNascimento;

    @Enumerated(EnumType.STRING)
    @Column(length = 30)
    private Genero genero;

    @Enumerated(EnumType.STRING)
    @Column(length = 30)
    private EstadoCivil estadoCivil;

    @Column(length = 20)
    private String celular;

    @Enumerated(EnumType.STRING)
    @Column(length = 2)
    private Uf uf;

    @Column(length = 100)
    private String cidade;

    @Column(nullable = false)
    private boolean onboardingConcluido;

    @Column(nullable = false, updatable = false)
    private LocalDateTime dataCriacao;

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

    @PrePersist
    void inicializarDataCriacao() {
        if (this.dataCriacao == null) {
            this.dataCriacao = LocalDateTime.now();
        }
    }

    public boolean isCadastroCompleto() {
        return emailVerificado
                && primeiroNomeDoUsuario != null && !primeiroNomeDoUsuario.isBlank()
                && sobrenomeDoUsuario != null && !sobrenomeDoUsuario.isBlank()
                && dataNascimento != null
                && genero != null;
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

    public LocalDate getDataNascimento() {
        return dataNascimento;
    }

    public void setDataNascimento(LocalDate dataNascimento) {
        this.dataNascimento = dataNascimento;
    }

    public Genero getGenero() {
        return genero;
    }

    public void setGenero(Genero genero) {
        this.genero = genero;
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

    public LocalDateTime getDataCriacao() {
        return dataCriacao;
    }

    public void setDataCriacao(LocalDateTime dataCriacao) {
        this.dataCriacao = dataCriacao;
    }

    @Override
    public int hashCode() {
        return Objects.hashCode(usuarioId);
    }

    @Override
    public boolean equals(Object obj) {
        if (this == obj) {
            return true;
        }
        if (!(obj instanceof Usuario other)) {
            return false;
        }
        return Objects.equals(usuarioId, other.usuarioId);
    }
}