package com.budgeit.entity;

import java.math.BigDecimal;
import java.util.UUID;

import com.budgeit.enums.Genero;
import com.budgeit.enums.GeneroPet;
import com.budgeit.enums.GrauParentesco;
import com.budgeit.enums.TipoAnimal;
import com.budgeit.enums.TipoDependente;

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
@Table(name = "tb_dependente")
public class Dependente {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID idDependente;

    @Column(nullable = false, length = 100)
    private String nomeDependente;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    private TipoDependente tipoDependente;

    @Enumerated(EnumType.STRING)
    @Column(length = 30)
    private GrauParentesco grauParentesco;

    @Enumerated(EnumType.STRING)
    @Column(length = 30)
    private TipoAnimal tipoAnimal;

    @Enumerated(EnumType.STRING)
    @Column(length = 30)
    private Genero genero;

    @Enumerated(EnumType.STRING)
    @Column(length = 30)
    private GeneroPet generoPet;

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal gastosFixosMensais;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "usuario_id", nullable = false)
    private Usuario usuario;

    public Dependente() {
    }

    public Dependente(UUID idDependente, String nomeDependente, TipoDependente tipoDependente,
            GrauParentesco grauParentesco, TipoAnimal tipoAnimal, Genero genero, GeneroPet generoPet,
            BigDecimal gastosFixosMensais, Usuario usuario) {
        this.idDependente = idDependente;
        this.nomeDependente = nomeDependente;
        this.tipoDependente = tipoDependente;
        this.grauParentesco = grauParentesco;
        this.tipoAnimal = tipoAnimal;
        this.genero = genero;
        this.generoPet = generoPet;
        this.gastosFixosMensais = gastosFixosMensais;
        this.usuario = usuario;
    }

    public UUID getIdDependente() {
        return idDependente;
    }

    public void setIdDependente(UUID idDependente) {
        this.idDependente = idDependente;
    }

    public String getNomeDependente() {
        return nomeDependente;
    }

    public void setNomeDependente(String nomeDependente) {
        this.nomeDependente = nomeDependente;
    }

    public TipoDependente getTipoDependente() {
        return tipoDependente;
    }

    public void setTipoDependente(TipoDependente tipoDependente) {
        this.tipoDependente = tipoDependente;
    }

    public GrauParentesco getGrauParentesco() {
        return grauParentesco;
    }

    public void setGrauParentesco(GrauParentesco grauParentesco) {
        this.grauParentesco = grauParentesco;
    }

    public TipoAnimal getTipoAnimal() {
        return tipoAnimal;
    }

    public void setTipoAnimal(TipoAnimal tipoAnimal) {
        this.tipoAnimal = tipoAnimal;
    }

    public Genero getGenero() {
        return genero;
    }

    public void setGenero(Genero genero) {
        this.genero = genero;
    }

    public GeneroPet getGeneroPet() {
        return generoPet;
    }

    public void setGeneroPet(GeneroPet generoPet) {
        this.generoPet = generoPet;
    }

    public BigDecimal getGastosFixosMensais() {
        return gastosFixosMensais;
    }

    public void setGastosFixosMensais(BigDecimal gastosFixosMensais) {
        this.gastosFixosMensais = gastosFixosMensais;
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
        result = prime * result + ((idDependente == null) ? 0 : idDependente.hashCode());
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
        Dependente other = (Dependente) obj;
        if (idDependente == null) {
            if (other.idDependente != null)
                return false;
        } else if (!idDependente.equals(other.idDependente))
            return false;
        return true;
    }
}