package com.budgeit.entity;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.Objects;
import java.util.UUID;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;

@Entity
@Table(
    name = "tb_resumo_mensal",
    uniqueConstraints = @UniqueConstraint(
        name = "uk_resumo_mensal_usuario_mes",
        columnNames = {"usuario_id", "mes_referencia"}
    )
)
public class ResumoMensal {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID idResumo;

    @Column(name = "mes_referencia", nullable = false, length = 7)
    private String mesReferencia;

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal rendaTotal;

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal totalDespesas;

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal totalGastosFixos;

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal valorPoupado;

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal totalEssenciais;

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal totalNaoEssenciais;

    @Column(nullable = false, updatable = false)
    private LocalDateTime dataEncerramento;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "usuario_id", nullable = false)
    private Usuario usuario;

    public ResumoMensal() {
    }

    public ResumoMensal(
            UUID idResumo,
            String mesReferencia,
            BigDecimal rendaTotal,
            BigDecimal totalDespesas,
            BigDecimal totalGastosFixos,
            BigDecimal valorPoupado,
            BigDecimal totalEssenciais,
            BigDecimal totalNaoEssenciais,
            LocalDateTime dataEncerramento,
            Usuario usuario) {
        this.idResumo = idResumo;
        this.mesReferencia = mesReferencia;
        this.rendaTotal = rendaTotal;
        this.totalDespesas = totalDespesas;
        this.totalGastosFixos = totalGastosFixos;
        this.valorPoupado = valorPoupado;
        this.totalEssenciais = totalEssenciais;
        this.totalNaoEssenciais = totalNaoEssenciais;
        this.dataEncerramento = dataEncerramento;
        this.usuario = usuario;
    }

    @PrePersist
    void inicializarDataEncerramento() {
        if (this.dataEncerramento == null) {
            this.dataEncerramento = LocalDateTime.now();
        }
    }

    public boolean atualizarTotais(
            BigDecimal rendaTotal,
            BigDecimal totalDespesas,
            BigDecimal totalGastosFixos,
            BigDecimal valorPoupado,
            BigDecimal totalEssenciais,
            BigDecimal totalNaoEssenciais) {

        boolean alterado = !iguais(this.rendaTotal, rendaTotal)
                || !iguais(this.totalDespesas, totalDespesas)
                || !iguais(this.totalGastosFixos, totalGastosFixos)
                || !iguais(this.valorPoupado, valorPoupado)
                || !iguais(this.totalEssenciais, totalEssenciais)
                || !iguais(this.totalNaoEssenciais, totalNaoEssenciais);

        if (alterado) {
            this.rendaTotal = rendaTotal;
            this.totalDespesas = totalDespesas;
            this.totalGastosFixos = totalGastosFixos;
            this.valorPoupado = valorPoupado;
            this.totalEssenciais = totalEssenciais;
            this.totalNaoEssenciais = totalNaoEssenciais;
        }

        return alterado;
    }

    private boolean iguais(BigDecimal a, BigDecimal b) {
        if (a == null && b == null) {
            return true;
        }
        if (a == null || b == null) {
            return false;
        }
        return a.compareTo(b) == 0;
    }

    public UUID getIdResumo() {
        return idResumo;
    }

    public void setIdResumo(UUID idResumo) {
        this.idResumo = idResumo;
    }

    public String getMesReferencia() {
        return mesReferencia;
    }

    public void setMesReferencia(String mesReferencia) {
        this.mesReferencia = mesReferencia;
    }

    public BigDecimal getRendaTotal() {
        return rendaTotal;
    }

    public void setRendaTotal(BigDecimal rendaTotal) {
        this.rendaTotal = rendaTotal;
    }

    public BigDecimal getTotalDespesas() {
        return totalDespesas;
    }

    public void setTotalDespesas(BigDecimal totalDespesas) {
        this.totalDespesas = totalDespesas;
    }

    public BigDecimal getTotalGastosFixos() {
        return totalGastosFixos;
    }

    public void setTotalGastosFixos(BigDecimal totalGastosFixos) {
        this.totalGastosFixos = totalGastosFixos;
    }

    public BigDecimal getValorPoupado() {
        return valorPoupado;
    }

    public void setValorPoupado(BigDecimal valorPoupado) {
        this.valorPoupado = valorPoupado;
    }

    public BigDecimal getTotalEssenciais() {
        return totalEssenciais;
    }

    public void setTotalEssenciais(BigDecimal totalEssenciais) {
        this.totalEssenciais = totalEssenciais;
    }

    public BigDecimal getTotalNaoEssenciais() {
        return totalNaoEssenciais;
    }

    public void setTotalNaoEssenciais(BigDecimal totalNaoEssenciais) {
        this.totalNaoEssenciais = totalNaoEssenciais;
    }

    public LocalDateTime getDataEncerramento() {
        return dataEncerramento;
    }

    public void setDataEncerramento(LocalDateTime dataEncerramento) {
        this.dataEncerramento = dataEncerramento;
    }

    public Usuario getUsuario() {
        return usuario;
    }

    public void setUsuario(Usuario usuario) {
        this.usuario = usuario;
    }

    @Override
    public int hashCode() {
        return Objects.hash(idResumo);
    }

    @Override
    public boolean equals(Object obj) {
        if (this == obj) {
            return true;
        }
        if (!(obj instanceof ResumoMensal other)) {
            return false;
        }
        return Objects.equals(idResumo, other.idResumo);
    }
}