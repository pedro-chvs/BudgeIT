package com.budgeit.entity;

import java.math.BigDecimal;
import java.util.UUID;

public class Categoria {

    private UUID id;
    private String nome;
    private BigDecimal limiteMensal;
    private boolean isPersonalizada;
    private Usuario usuario;

    public Categoria(UUID id, String nome, BigDecimal limiteMensal, boolean isPersonalizada, Usuario usuario) {
        this.id = id;
        this.nome = nome;
        this.limiteMensal = limiteMensal;
        this.isPersonalizada = isPersonalizada;
        this.usuario= usuario;
    }

    public UUID getId() {
        return id;
    }

    //o id nao se pode mudar

    public String getNome() {
        return nome;
    }

   //necessario metodo especifico para alteracao do nome

    public BigDecimal getLimiteMensal() {
        return limiteMensal;
    }

    //a alteracao do limite mensal precisa ser controlada

    public boolean isPersonalizada() {
        return isPersonalizada;
    }

    //a definicao de se é personalizada ou nao ocorre na hora da criação

    public Usuario getUsuario(){
        return usuario;
    }

    //cada categoria pertence a um usuario, nao tem porque manipular esse dado com setter 
    
}
