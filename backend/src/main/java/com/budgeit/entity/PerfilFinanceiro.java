package com.budgeit.entity;

import java.math.BigDecimal;
import java.util.UUID;

import com.budgeit.enums.TipoRenda;

public class PerfilFinanceiro {

    private UUID id;
    private TipoRenda tipoRenda;
    private BigDecimal rendaMensal;
    private BigDecimal gastosFixosMensais;
    private BigDecimal metaGastosFixosMensais;
    private Usuario usuario;
    
    public PerfilFinanceiro(UUID id, TipoRenda tipoRenda, BigDecimal rendaMensal, BigDecimal gastosFixosMensais,
            BigDecimal metaGastosFixosMensais, Usuario usuario) {
        this.id = id;
        this.tipoRenda = tipoRenda;
        this.rendaMensal = rendaMensal;
        this.gastosFixosMensais = gastosFixosMensais;
        this.metaGastosFixosMensais = metaGastosFixosMensais;
        this.usuario = usuario;
    }

    public UUID getId() {
        return id;
    }

    //id nao se altera

    public TipoRenda getTipoRenda() {
        return tipoRenda;
    }

    //deve se tomar cuidado pra fazer essa alteracao

    public BigDecimal getRendaMensal() {
        return rendaMensal;
    }

    //idem de tipo renda

    public BigDecimal getGastosFixosMensais() {
        return gastosFixosMensais;
    }

    //idem de tipon de renda

    public BigDecimal getMetaGastosFixosMensais() {
        return metaGastosFixosMensais;
    }

   //idem de tipo renda

    public Usuario getUsuario() {
        return usuario;
    }

    //usuario nao se altera

    

}
