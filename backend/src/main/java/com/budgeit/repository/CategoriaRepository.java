package com.budgeit.repository;

import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

import com.budgeit.entity.Categoria;

public interface CategoriaRepository extends JpaRepository<Categoria, UUID> {

}
