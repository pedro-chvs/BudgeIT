package com.budgeit.repository;

import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

import com.budgeit.entity.Receita;

public interface ReceitaRepository extends JpaRepository<Receita,UUID> {

}
