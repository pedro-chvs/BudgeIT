package com.budgeit.repository;

import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

import com.budgeit.entity.Despesa;

public interface DespesaRepository extends JpaRepository<Despesa, UUID> {

}
