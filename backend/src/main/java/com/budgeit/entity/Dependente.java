package com.budgeit.entity;

import java.math.BigDecimal;
import java.util.UUID;

import com.budgeit.enums.TipoDependente;

public class Dependente {

    private UUID id;
    private String nome;
    private TipoDependente tipoDependente;
    private BigDecimal gastosFixosMensais;
    private Usuario usuario;

    public Dependente(UUID id, String nome, TipoDependente tipoDependente, BigDecimal gastosFixosMensais, Usuario usuario) {
        this.id = id;
        this.nome = nome;
        this.tipoDependente = tipoDependente;
        this.gastosFixosMensais = gastosFixosMensais;
        this.usuario = usuario;

    }

    public UUID getId() {
        return id;
    }

    //id  nao muda 

    public String getNome() {
        return nome;
    }

   //metodo proprio pra evitar problemas de seguranca

    public TipoDependente getTipoDependente() {
        return tipoDependente;
    }

  //merma coisa do nome

    public BigDecimal getGastosFixosMensais() {
        return gastosFixosMensais;
    }

    //idem do nome
    
    public Usuario getUsuario(){
        return usuario;
    }

    //nao faz sentido alteraer um usuario
    
}