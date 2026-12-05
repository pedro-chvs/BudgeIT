package com.budgeit.entity;

import java.time.LocalDateTime;
import java.util.UUID;

public class Usuario {

    private UUID id;
    private String nome;
    private String sobrenome;
    private String email;
    private String senha;
    private boolean emailVerificado;
    private LocalDateTime dataCadastro;

    

    public Usuario(UUID id, String nome, String sobrenome, String email, String senha, boolean emailVerificado,
            LocalDateTime dataCadastro) {

        this.id = id;
        this.nome = nome;
        this.sobrenome = sobrenome;
        this.email = email;
        this.senha = senha;
        this.emailVerificado = emailVerificado;
        this.dataCadastro = dataCadastro;

    }

    public UUID getId() {
        return id;
    }

    //sem set porque id é imutável

    public String getNome() {
        return nome;
    }

   //fazer um metodo especifico pra alterar nome

    public String getSobrenome() {
        return sobrenome;
    }

    //mesmo caso de nome


    //senha é um caso especifico porque precisa ser evitado exposicao desnecessária
    public String getEmail() {
        return email;
    }

   //pra alterar email tem que validar antes

    public boolean isEmailVerificado() {
        return emailVerificado;
    }


    public LocalDateTime getDataCadastro() {
        return dataCadastro;
    }

}   

