package com.budgeit.entity;

import java.math.BigDecimal;
import java.util.UUID;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity 
@Table(name = "tb_categoria")
public class Categoria {

    @Id 
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID idCategoria;

    @Column(nullable = false)
    private String nomeCategoria;

    @Column(nullable = false)
    private BigDecimal limiteMensal;

    @Column(nullable = false)
    private boolean personalizada;

    @Column(nullable = false)
    private Usuario usuario;

    public Categoria(){
        
    }

    public Categoria(UUID idCategoria, String nomeCategoria, BigDecimal limiteMensal, boolean personalizada,
            Usuario usuario) {
        this.idCategoria = idCategoria;
        this.nomeCategoria = nomeCategoria;
        this.limiteMensal = limiteMensal;
        this.personalizada = personalizada;
        this.usuario = usuario;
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

    
    
}
