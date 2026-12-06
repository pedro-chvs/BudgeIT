package com.budgeit.entity;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.UUID;

import org.aspectj.apache.bcel.generic.RET;

public class Despesa {

    private UUID idDespesa;
    private String nomeDespesa;
    private BigDecimal valorDaDespesa;
    private LocalDateTime dataDaDespesa;
    private boolean isDespesaEssencial;
    private String observacaoDaDespesa;
    private Usuario usuario;
    private Categoria categoria;
    private Dependente dependente;

    public Despesa(UUID idDespesa, String nomeDespesa, BigDecimal valorDaDespesa, LocalDateTime dataDaDespesa,
            boolean isDespesaEssencial, String observacaoDaDespesa, Usuario usuario, Categoria categoria, Dependente dependente) {
        this.idDespesa = idDespesa;
        this.nomeDespesa = nomeDespesa;
        this.valorDaDespesa = valorDaDespesa;
        this.dataDaDespesa = dataDaDespesa;
        this.isDespesaEssencial = isDespesaEssencial;
        this.observacaoDaDespesa = observacaoDaDespesa;
        this.usuario = usuario;
        this.categoria = categoria;
        this.dependente = dependente;

    }

    public UUID getIdDespesa() {
        return idDespesa;
    }

    //id nao se altera

    public String getNomeDespesa() {
        return nomeDespesa;
    }

   //metodo proprio privado

    public BigDecimal getValorDaDespesa() {
        return valorDaDespesa;
    }

   //idem de nome

    public LocalDateTime getDataDaDespesa() {
        return dataDaDespesa;
    }

  //idem de nome

    public boolean isDespesaEssencial() {
        return isDespesaEssencial;
    }

    //idem de nome


    public String getObservacaoDaDespesa() {
        return observacaoDaDespesa;
    }

   //idem de nome
    
   public Usuario getUsuario(){
        return usuario;
   }

   //idem de id

   public Categoria getCategoria(){
        return categoria;
   }

   //idem do nome

   public Dependente getDependente(){
        return dependente;
   }

   //idem do nome
}
