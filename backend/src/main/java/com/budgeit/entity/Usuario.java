package com.budgeit.entity;

import java.time.LocalDateTime;
import java.util.UUID;

public class Usuario {

    private UUID idUsuario;
    private String nomeUsuario;
    private String sobrenomeUsuario;
    private String emailUsuario;
    private String senha;
    private boolean emailVerificado;
    private LocalDateTime dataDeCadastroDoUsuario;

    

    public Usuario(UUID idUsuario, String nomeUsuario, String sobrenomeUsuario, String emailUsuario, String senha, boolean emailVerificado,
            LocalDateTime dataDeCadastroDoUsuario) {

        this.idUsuario = idUsuario;
        this.nomeUsuario = nomeUsuario;
        this.sobrenomeUsuario = sobrenomeUsuario;
        this.emailUsuario = emailUsuario;
        this.senha = senha;
        this.emailVerificado = emailVerificado;
        this.dataDeCadastroDoUsuario = dataDeCadastroDoUsuario;

    }

    public UUID getidUsuario() {
        return idUsuario;
    }

    //sem set porque idUsuario é imutável

    public String getNome() {
        return nomeUsuario;
    }

   //fazer um metodo especifico pra alterar nome

    public String getSobrenomeUsuario() {
        return sobrenomeUsuario;
    }

    //mesmo caso de nomeUsuario


    //senha é um caso especifico porque precisa ser evitado exposicao desnecessária
    
    public String getEmailUsuario() {
        return emailUsuario;
    }

   //pra alterar email tem que validar Usuario antes

    public boolean isEmailVerificado() {
        return emailVerificado;
    }

    //nao pode se ter um setter de emailverificado ainda porque precisa de validação

    public LocalDateTime getDataDeCadastroDoUsuario() {
        return dataDeCadastroDoUsuario;
    }

    //nao faz sentido alterar a data de criacao do usuario

}   

