package com.budgeit.dto.usuario;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.UUID;

import com.budgeit.enums.EstadoCivil;
import com.budgeit.enums.Genero;
import com.budgeit.enums.Uf;

public record UsuarioResponse(
        UUID idUsuario,
        String nomeUsuario,
        String sobrenomeUsuario,
        String emailUsuario,
        boolean emailVerificado,
        LocalDateTime dataCriacao,
        LocalDate dataNascimento,
        Genero genero,
        EstadoCivil estadoCivil,
        String celular,
        Uf uf,
        String cidade,
        boolean onboardingConcluido) {
}
