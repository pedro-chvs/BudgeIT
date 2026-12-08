package com.budgeit.entity;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.UUID;

import com.budgeit.enums.CategoriaObjetivo;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity 
@Table(name = "tb_objetivo")
public class Objetivo {

    @Id 
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID idObjetivo;

    @Column(nullable = false)
    private CategoriaObjetivo categoriaObjetivo;

    @Column(nullable = false)
    private BigDecimal valorObjetivo;

    @Column(nullable = false)
    private BigDecimal valorGuardado;

    @Column(nullable = false)
    private LocalDate dataLimite;

    private String motivo;

    @Column(nullable = false)
    private boolean objetivoFinal;

    @Column(nullable = false)
    private Usuario usuario;

    public Objetivo(){
        
    }
    public Objetivo(UUID idObjetivo, CategoriaObjetivo categoriaObjetivo, BigDecimal valorObjetivo,
            BigDecimal valorGuardado, LocalDate dataLimite, String motivo, boolean objetivoFinal, Usuario usuario) {
        this.idObjetivo = idObjetivo;
        this.categoriaObjetivo = categoriaObjetivo;
        this.valorObjetivo = valorObjetivo;
        this.valorGuardado = valorGuardado;
        this.dataLimite = dataLimite;
        this.motivo = motivo;
        this.objetivoFinal = objetivoFinal;
        this.usuario = usuario;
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
        if (this == obj)
            return true;
        if (obj == null)
            return false;
        if (getClass() != obj.getClass())
            return false;
        Objetivo other = (Objetivo) obj;
        if (idObjetivo == null) {
            if (other.idObjetivo != null)
                return false;
        } else if (!idObjetivo.equals(other.idObjetivo))
            return false;
        return true;
    }

    
}
