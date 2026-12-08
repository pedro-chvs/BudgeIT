package com.budgeit.entity;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.time.YearMonth;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

import jakarta.persistence.CollectionTable;
import jakarta.persistence.Column;
import jakarta.persistence.ElementCollection;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;

@Entity
@Table(name = "tb_despesa")
public class Despesa {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID idDespesa;

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal valorDaDespesa;

    @Column(nullable = false)
    private LocalDateTime dataDaDespesa;

    @Column(nullable = false)
    private boolean essencial;

    @Column(length = 500)
    private String observacao;

    @ElementCollection
    @CollectionTable(name = "tb_despesa_tags", joinColumns = @JoinColumn(name = "despesa_id"))
    @Column(name = "tag", nullable = false, length = 50)
    private List<String> tags = new ArrayList<>();

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "usuario_id", nullable = false)
    private Usuario usuario;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "categoria_id", nullable = false)
    private Categoria categoria;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "dependente_id")
    private Dependente dependente;

    public Despesa() {
    }

    public Despesa(UUID idDespesa, BigDecimal valorDaDespesa, LocalDateTime dataDaDespesa, boolean essencial,
                   String observacao, List<String> tags, Usuario usuario, Categoria categoria, Dependente dependente) {
        this.idDespesa = idDespesa;
        this.valorDaDespesa = valorDaDespesa;
        this.dataDaDespesa = dataDaDespesa;
        this.essencial = essencial;
        this.observacao = observacao;
        this.tags = tags != null ? new ArrayList<>(tags) : new ArrayList<>();
        this.usuario = usuario;
        this.categoria = categoria;
        this.dependente = dependente;
    }

    public boolean pertenceAoMes(YearMonth mes) {
        if (mes == null || dataDaDespesa == null) {
            return false;
        }
        return YearMonth.from(dataDaDespesa).equals(mes);
    }

    public void substituirTags(List<String> novasTags) {
        if (this.tags == null) {
            this.tags = new ArrayList<>();
        }
        this.tags.clear();
        if (novasTags != null) {
            this.tags.addAll(novasTags);
        }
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