package com.budgeit.entity;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.UUID;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;

@Entity
@Table(
    name = "tb_categoria",
    uniqueConstraints = @UniqueConstraint(
        name = "uk_categoria_usuario_nome",
        columnNames = {"usuario_id", "nome_categoria"}
    )
)
public class Categoria {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID idCategoria;

    @Column(name = "nome_categoria", nullable = false, length = 100)
    private String nomeCategoria;

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal limiteMensal;

    @Column(nullable = false)
    private boolean personalizada;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "usuario_id", nullable = false)
    private Usuario usuario;

    public Categoria() {
    }

    public Categoria(UUID idCategoria, String nomeCategoria, BigDecimal limiteMensal, boolean personalizada,
                     Usuario usuario) {
        this.idCategoria = idCategoria;
        this.nomeCategoria = nomeCategoria;
        this.limiteMensal = limiteMensal;
        this.personalizada = personalizada;
        this.usuario = usuario;
    }

    public void atualizarLimiteMensal(BigDecimal novoLimite) {
        if (novoLimite == null || novoLimite.compareTo(BigDecimal.ZERO) < 0) {
            throw new IllegalArgumentException("O limite mensal da categoria não pode ser nulo ou negativo.");
        }
        this.limiteMensal = novoLimite.setScale(2, RoundingMode.HALF_UP);
    }

    /**
     * RF09: Indica se o teto da categoria foi atingido ou ultrapassado (quando há teto positivo configurado).
     */
    public boolean isLimiteUltrapassado(BigDecimal totalGasto) {
        if (limiteMensal == null || limiteMensal.compareTo(BigDecimal.ZERO) <= 0) {
            return false;
        }
        BigDecimal gasto = totalGasto != null ? totalGasto : BigDecimal.ZERO;
        return gasto.compareTo(limiteMensal) >= 0;
    }

    public UUID getIdCategoria() {
        return idCategoria;
    }

    public void setIdCategoria(UUID idCategoria) {
        this.idCategoria = idCategoria;
    }

    public String getNomeCategoria() {
        return nomeCategoria;
    }

    public void setNomeCategoria(String nomeCategoria) {
        this.nomeCategoria = nomeCategoria;
    }

    public BigDecimal getLimiteMensal() {
        return limiteMensal;
    }

    public void setLimiteMensal(BigDecimal limiteMensal) {
        this.limiteMensal = limiteMensal;
    }

    public boolean isPersonalizada() {
        return personalizada;
    }

    public void setPersonalizada(boolean personalizada) {
        this.personalizada = personalizada;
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
        result = prime * result + ((idCategoria == null) ? 0 : idCategoria.hashCode());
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
        Categoria other = (Categoria) obj;
        if (idCategoria == null) {
            if (other.idCategoria != null)
                return false;
        } else if (!idCategoria.equals(other.idCategoria))
            return false;
        return true;
    }
}