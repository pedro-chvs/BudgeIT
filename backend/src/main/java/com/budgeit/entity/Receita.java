    package com.budgeit.entity;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.UUID;

import com.budgeit.enums.TipoRenda;

public class Receita {

    private UUID id;
    private String descricao;
    private BigDecimal valor;
    private LocalDateTime data;
    private TipoRenda tipoRenda;
    private Usuario usuario;

    public Receita(UUID id, String descricao, BigDecimal valor, LocalDateTime data, TipoRenda tipoRenda, Usuario usuario) {
        this.id = id;
        this.descricao = descricao;
        this.valor = valor;
        this.data = data;
        this.tipoRenda = tipoRenda;
        this.usuario = usuario;
    }

    public UUID getId() {
        return id;
    }

   //id nao se altera

    public String getDescricao() {
        return descricao;
    }

  //desc tem metodo proprio privado

    public BigDecimal getValor() {
        return valor;
    }

  //idem de descricao

    public LocalDateTime getData() {
        return data;
    }

   //idem de descricao

    public TipoRenda getTipoRenda() {
        return tipoRenda;
    }

    //idem de descricao
    
    public Usuario getUsuario(){
        return usuario;
    }

    //usuario nao se altera
}
