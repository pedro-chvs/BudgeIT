package com.budgeit.repository;

import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

import com.budgeit.entity.Renda;

public interface RendaRepository extends JpaRepository<Renda, UUID> {
}
