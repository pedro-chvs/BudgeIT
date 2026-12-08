package com.budgeit.repository;

import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

import com.budgeit.entity.Objetivo;

public interface ObjetivoRepository extends JpaRepository<Objetivo, UUID> {

}
