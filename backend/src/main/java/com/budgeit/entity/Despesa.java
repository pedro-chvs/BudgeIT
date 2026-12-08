package com.budgeit.entity;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity 
@Table (name = "tb_despesa")
public class Despesa {

    @Id 
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID idDespesa;

    @Column(nullable = false)
    private BigDecimal valorDaDespesa;

    @Column(nullable = false)
    private LocalDateTime dataDaDespesa;

    @Column(nullable = false)
    private boolean essencial;

    private String observacao;

    //precisa revisar isso aqui pro construtor e nao se cria setter pra lista
    private List<String> tags;

    @Column(nullable = false)
    private Usuario usuario;

    @Column(nullable = false)
    private Categoria categoria;

    private Dependente dependente;

    public Despesa(){
        
    }
    public Despesa(UUID idDespesa, BigDecimal valorDaDespesa, LocalDateTime dataDaDespesa, boolean essencial,
            String observacao, List<String> tags, Usuario usuario, Categoria categoria, Dependente dependente) {
        this.idDespesa = idDespesa;
        this.valorDaDespesa = valorDaDespesa;
        this.dataDaDespesa = dataDaDespesa;
        this.essencial = essencial;
        this.observacao = observacao;
        this.tags = tags;
        this.usuario = usuario;
        this.categoria = categoria;
        this.dependente = dependente;
    }

    public UUID getIdDespesa() {
        return idDespesa;
    }

    public void setIdDespesa(UUID idDespesa) {
        this.idDespesa = idDespesa;
    }

    public BigDecimal getValorDaDespesa() {
        return valorDaDespesa;
    }

    public void setValorDaDespesa(BigDecimal valorDaDespesa) {
        this.valorDaDespesa = valorDaDespesa;
    }

    public LocalDateTime getDataDaDespesa() {
        return dataDaDespesa;
    }

    public void setDataDaDespesa(LocalDateTime dataDaDespesa) {
        this.dataDaDespesa = dataDaDespesa;
    }

    public boolean isEssencial() {
        return essencial;
    }

    public void setEssencial(boolean essencial) {
        this.essencial = essencial;
    }

    public String getObservacao() {
        return observacao;
    }

    public void setObservacao(String observacao) {
        this.observacao = observacao;
    }

    public List<String> getTags() {
        return tags;
    }

    public Usuario getUsuario() {
        return usuario;
    }

    public void setUsuario(Usuario usuario) {
        this.usuario = usuario;
    }

    public Categoria getCategoria() {
        return categoria;
    }

    public void setCategoria(Categoria categoria) {
        this.categoria = categoria;
    }

    public Dependente getDependente() {
        return dependente;
    }

    public void setDependente(Dependente dependente) {
        this.dependente = dependente;
    }

    @Override
    public int hashCode() {
        final int prime = 31;
        int result = 1;
        result = prime * result + ((idDespesa == null) ? 0 : idDespesa.hashCode());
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
        Despesa other = (Despesa) obj;
        if (idDespesa == null) {
            if (other.idDespesa != null)
                return false;
        } else if (!idDespesa.equals(other.idDespesa))
            return false;
        return true;
    }

    
}
