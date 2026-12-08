package com.budgeit.entity;

import java.math.BigDecimal;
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
import jakarta.persistence.OneToOne;
import jakarta.persistence.Table;

@Entity
@Table(name = "tb_perfil_financeiro")
public class PerfilFinanceiro {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    private TipoRenda tipoRenda;

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal rendaMensal;

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal gastosFixosMensais;

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal metaGastosFixosMensais;

    @OneToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "usuario_id", nullable = false, unique = true)
    private Usuario usuario;

    public PerfilFinanceiro() {
    }

    public PerfilFinanceiro(UUID id, TipoRenda tipoRenda, BigDecimal rendaMensal, BigDecimal gastosFixosMensais,
            BigDecimal metaGastosFixosMensais, Usuario usuario) {
        this.id = id;
        this.tipoRenda = tipoRenda;
        this.rendaMensal = rendaMensal;
        this.gastosFixosMensais = gastosFixosMensais;
        this.metaGastosFixosMensais = metaGastosFixosMensais;
        this.usuario = usuario;
    }

    public UUID getId() {
        return id;
    }

    public void setId(UUID id) {
        this.id = id;
    }

    public TipoRenda getTipoRenda() {
        return tipoRenda;
    }

    public void setTipoRenda(TipoRenda tipoRenda) {
        this.tipoRenda = tipoRenda;
    }

    public BigDecimal getRendaMensal() {
        return rendaMensal;
    }

    public void setRendaMensal(BigDecimal rendaMensal) {
        this.rendaMensal = rendaMensal;
    }

    public BigDecimal getGastosFixosMensais() {
        return gastosFixosMensais;
    }

    public void setGastosFixosMensais(BigDecimal gastosFixosMensais) {
        this.gastosFixosMensais = gastosFixosMensais;
    }

    public BigDecimal getMetaGastosFixosMensais() {
        return metaGastosFixosMensais;
    }

    public void setMetaGastosFixosMensais(BigDecimal metaGastosFixosMensais) {
        this.metaGastosFixosMensais = metaGastosFixosMensais;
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
        result = prime * result + ((id == null) ? 0 : id.hashCode());
        return result;
    }

    @Override
    public boolean equals(Object obj) {
        if (this == obj)
            return true;
        if (obj == null)
            return false;
        if (getClass() != obj.getClass())
            return false;
        PerfilFinanceiro other = (PerfilFinanceiro) obj;
        if (id == null) {
            if (other.id != null)
                return false;
        } else if (!id.equals(other.id))
            return false;
        return true;
    }
}