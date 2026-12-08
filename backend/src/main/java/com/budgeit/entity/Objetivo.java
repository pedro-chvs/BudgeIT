package com.budgeit.entity;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.util.UUID;

import com.budgeit.enums.CategoriaObjetivo;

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
@Table(name = "tb_objetivo")
public class Objetivo {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID idObjetivo;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private CategoriaObjetivo categoriaObjetivo;

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal valorObjetivo;

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal valorGuardado;

    @Column(nullable = false)
    private LocalDate dataLimite;

    @Column(length = 500)
    private String motivo;

    @Column(nullable = false)
    private boolean objetivoFinal;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "usuario_id", nullable = false)
    private Usuario usuario;

    public Objetivo() {
    }

    public Objetivo(
            UUID idObjetivo,
            CategoriaObjetivo categoriaObjetivo,
            BigDecimal valorObjetivo,
            BigDecimal valorGuardado,
            LocalDate dataLimite,
            String motivo,
            boolean objetivoFinal,
            Usuario usuario) {
        this.idObjetivo = idObjetivo;
        this.categoriaObjetivo = categoriaObjetivo;
        this.valorObjetivo = valorObjetivo;
        this.valorGuardado = valorGuardado;
        this.dataLimite = dataLimite;
        this.motivo = motivo;
        this.objetivoFinal = objetivoFinal;
        this.usuario = usuario;
    }

    public void adicionarValorGuardado(BigDecimal valor) {
        if (valor == null || valor.compareTo(BigDecimal.ZERO) <= 0) {
            throw new IllegalArgumentException("O valor do aporte deve ser maior que zero.");
        }
        BigDecimal atual = this.valorGuardado != null ? this.valorGuardado : BigDecimal.ZERO;
        this.valorGuardado = atual.add(valor).setScale(2, RoundingMode.HALF_UP);
    }

    public double calcularProgresso() {
        if (valorObjetivo == null || valorObjetivo.compareTo(BigDecimal.ZERO) <= 0 || valorGuardado == null) {
            return 0.0;
        }
        BigDecimal percentual = valorGuardado
                .multiply(new BigDecimal("100"))
                .divide(valorObjetivo, 2, RoundingMode.HALF_UP);
        return Math.min(100.0, percentual.doubleValue());
    }

    public UUID getIdObjetivo() {
        return idObjetivo;
    }

    public void setIdObjetivo(UUID idObjetivo) {
        this.idObjetivo = idObjetivo;
    }

    public CategoriaObjetivo getCategoriaObjetivo() {
        return categoriaObjetivo;
    }

    public void setCategoriaObjetivo(CategoriaObjetivo categoriaObjetivo) {
        this.categoriaObjetivo = categoriaObjetivo;
    }

    public BigDecimal getValorObjetivo() {
        return valorObjetivo;
    }

    public void setValorObjetivo(BigDecimal valorObjetivo) {
        this.valorObjetivo = valorObjetivo;
    }

    public BigDecimal getValorGuardado() {
        return valorGuardado;
    }

    public void setValorGuardado(BigDecimal valorGuardado) {
        this.valorGuardado = valorGuardado;
    }

    public LocalDate getDataLimite() {
        return dataLimite;
    }

    public void setDataLimite(LocalDate dataLimite) {
        this.dataLimite = dataLimite;
    }

    public String getMotivo() {
        return motivo;
    }

    public void setMotivo(String motivo) {
        this.motivo = motivo;
    }

    public boolean isObjetivoFinal() {
        return objetivoFinal;
    }

    public void setObjetivoFinal(boolean objetivoFinal) {
        this.objetivoFinal = objetivoFinal;
    }

    public Usuario getUsuario() {
        return usuario;
    }

    public void setUsuario(Usuario usuario) {
        this.usuario = usuario;
    }

    @Override
    public int hashCode() {
        final int prime = 31;
        int result = 1;
        result = prime * result + ((idObjetivo == null) ? 0 : idObjetivo.hashCode());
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
        Objetivo other = (Objetivo) obj;
        if (idObjetivo == null) {
            return other.idObjetivo == null;
        }
        return idObjetivo.equals(other.idObjetivo);
    }
}