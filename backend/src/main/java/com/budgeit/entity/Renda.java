package com.budgeit.entity;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.Objects;
import java.util.UUID;

import com.budgeit.enums.TipoRenda;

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
@Table(name = "tb_renda")
public class Renda {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID idRenda;

    @Column(nullable = false)
    private String descricaoRenda;

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal valorRenda;

    @Column(nullable = false)
    private LocalDate dataRenda;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private TipoRenda tipoRenda;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "usuario_id", nullable = false)
    private Usuario usuario;

    public Renda() {
    }

    public Renda(
            UUID idRenda,
            String descricaoRenda,
            BigDecimal valorRenda,
            LocalDate dataRenda,
            TipoRenda tipoRenda,
            Usuario usuario) {
        this.idRenda = idRenda;
        this.descricaoRenda = descricaoRenda;
        this.valorRenda = valorRenda;
        this.dataRenda = dataRenda;
        this.tipoRenda = tipoRenda;
        this.usuario = usuario;
    }

    public UUID getIdRenda() {
        return idRenda;
    }

    public void setIdRenda(UUID idRenda) {
        this.idRenda = idRenda;
    }

    public String getDescricaoRenda() {
        return descricaoRenda;
    }

    public void setDescricaoRenda(String descricaoRenda) {
        this.descricaoRenda = descricaoRenda;
    }

    public BigDecimal getValorRenda() {
        return valorRenda;
    }

    public void setValorRenda(BigDecimal valorRenda) {
        this.valorRenda = valorRenda;
    }

    public LocalDate getDataRenda() {
        return dataRenda;
    }

    public void setDataRenda(LocalDate dataRenda) {
        this.dataRenda = dataRenda;
    }

    public TipoRenda getTipoRenda() {
        return tipoRenda;
    }

    public void setTipoRenda(TipoRenda tipoRenda) {
        this.tipoRenda = tipoRenda;
    }

    public Usuario getUsuario() {
        return usuario;
    }

    public void setUsuario(Usuario usuario) {
        this.usuario = usuario;
    }

    @Override
    public int hashCode() {
        return Objects.hash(idRenda);
    }

    @Override
    public boolean equals(Object obj) {
        if (this == obj) {
            return true;
        }
        if (!(obj instanceof Renda other)) {
            return false;
        }
        return Objects.equals(idRenda, other.idRenda);
    }
}