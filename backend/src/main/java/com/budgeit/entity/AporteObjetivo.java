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

@Entity
@Table(name = "tb_aporte_objetivo")
public class AporteObjetivo {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID idAporte;

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal valorAporte;

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal valorGuardadoAposAporte;

    @Column(nullable = false, updatable = false)
    private LocalDateTime dataAporte;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "objetivo_id", nullable = false)
    private Objetivo objetivo;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "usuario_id", nullable = false)
    private Usuario usuario;

    public AporteObjetivo() {
    }

    public AporteObjetivo(
            UUID idAporte,
            BigDecimal valorAporte,
            BigDecimal valorGuardadoAposAporte,
            LocalDateTime dataAporte,
            Objetivo objetivo,
            Usuario usuario) {
        this.idAporte = idAporte;
        this.valorAporte = valorAporte;
        this.valorGuardadoAposAporte = valorGuardadoAposAporte;
        this.dataAporte = dataAporte;
        this.objetivo = objetivo;
        this.usuario = usuario;
    }

    @PrePersist
    void inicializarDataAporte() {
        if (this.dataAporte == null) {
            this.dataAporte = LocalDateTime.now();
        }
    }

    public UUID getIdAporte() {
        return idAporte;
    }

    public void setIdAporte(UUID idAporte) {
        this.idAporte = idAporte;
    }

    public BigDecimal getValorAporte() {
        return valorAporte;
    }

    public void setValorAporte(BigDecimal valorAporte) {
        this.valorAporte = valorAporte;
    }

    public BigDecimal getValorGuardadoAposAporte() {
        return valorGuardadoAposAporte;
    }

    public void setValorGuardadoAposAporte(BigDecimal valorGuardadoAposAporte) {
        this.valorGuardadoAposAporte = valorGuardadoAposAporte;
    }

    public LocalDateTime getDataAporte() {
        return dataAporte;
    }

    public void setDataAporte(LocalDateTime dataAporte) {
        this.dataAporte = dataAporte;
    }

    public Objetivo getObjetivo() {
        return objetivo;
    }

    public void setObjetivo(Objetivo objetivo) {
        this.objetivo = objetivo;
    }

    public Usuario getUsuario() {
        return usuario;
    }

    public void setUsuario(Usuario usuario) {
        this.usuario = usuario;
    }

    @Override
    public int hashCode() {
        return Objects.hash(idAporte);
    }

    @Override
    public boolean equals(Object obj) {
        if (this == obj) {
            return true;
        }
        if (!(obj instanceof AporteObjetivo other)) {
            return false;
        }
        return Objects.equals(idAporte, other.idAporte);
    }
}