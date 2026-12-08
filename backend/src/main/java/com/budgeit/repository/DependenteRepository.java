package com.budgeit.repository;

import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

import com.budgeit.entity.Dependente;

public interface DependenteRepository extends JpaRepository<Dependente, UUID> {

}
