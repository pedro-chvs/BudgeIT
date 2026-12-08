package com.budgeit.dto.usuario;

import java.time.LocalDate;

import com.budgeit.enums.EstadoCivil;
import com.budgeit.enums.Genero;
import com.budgeit.enums.Uf;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Past;
import jakarta.validation.constraints.Size;

public record AtualizarPerfilRequest(
        @NotBlank(message = "Nome é obrigatório")
        @Size(max = 100, message = "Nome deve ter no máximo 100 caracteres")
        String nomeUsuario,

        @NotBlank(message = "Sobrenome é obrigatório")
        @Size(max = 100, message = "Sobrenome deve ter no máximo 100 caracteres")
        String sobrenomeUsuario,

        @NotNull(message = "Data de nascimento é obrigatória")
        @Past(message = "Data de nascimento deve ser anterior à data atual")
        LocalDate dataNascimento,

        @NotNull(message = "Gênero é obrigatório")
        Genero genero,

        EstadoCivil estadoCivil,

        @Size(max = 20, message = "Celular deve ter no máximo 20 caracteres")
        String celular,

        Uf uf,

        @Size(max = 100, message = "Cidade deve ter no máximo 100 caracteres")
        String cidade) {
}
