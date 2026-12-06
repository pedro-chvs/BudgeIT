package com.budgeit.entity;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.UUID;

public class Objetivo {

    private UUID id;
    private String nome;
    private BigDecimal valorObjetivo;
    private LocalDate prazo;
    private String motivacao;
    private BigDecimal valorAcumulado;
    private Usuario usuario;

    public Objetivo(UUID id, String nome, BigDecimal valorObjetivo, LocalDate prazo, String motivacao,
            BigDecimal valorAcumulado, Usuario usuario) {
        this.id = id;
        this.nome = nome;
        this.valorObjetivo = valorObjetivo;
        this.prazo = prazo;
        this.motivacao = motivacao;
        this.valorAcumulado = valorAcumulado;
        this.usuario = usuario;
    }

    public UUID getId() {
        return id;
    }

   //id nao se altera

    public String getNome() {
        return nome;
    }

   //metodo proprio privado

    public BigDecimal getValorObjetivo() {
        return valorObjetivo;
    }

    //idem de nome
    public LocalDate getPrazo() {
        return prazo;
    }

    //idem de nome

    public String getMotivacao() {
        return motivacao;
    }

   //idem de nome

    public BigDecimal getValorAcumulado() {
        return valorAcumulado;
    }

   //nao tem setter, mas tem outro metodo que soma ao valor ja acumulado

   public Usuario getUsuario(){
        return usuario;
   }

   //usuario nao se altera
}
