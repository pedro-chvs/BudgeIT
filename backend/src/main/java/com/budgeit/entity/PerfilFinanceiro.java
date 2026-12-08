package com.budgeit.entity;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.UUID;

import com.budgeit.enums.TipoRenda;

import jakarta.persistence.Column;
import jakarta.persistence.Embedded;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.OneToOne;
import jakarta.persistence.Table;

@Entity
@Table(name = "tb_perfil_financeiro")
public class PerfilFinanceiro {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private TipoRenda tipoRenda;

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal rendaMensal;

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal gastosFixosMensais;

    @Column(name = "meta_economia_mensal", nullable = false, precision = 12, scale = 2)
    private BigDecimal metaEconomiaMensal;

    @Column(name = "teto_gastos_global", nullable = false, precision = 12, scale = 2)
    private BigDecimal tetoGastosGlobal;

    @Embedded
    private PreferenciasNotificacao preferenciasNotificacao = PreferenciasNotificacao.padrao();

    @OneToOne(optional = false)
    @JoinColumn(name = "usuario_id", nullable = false, unique = true)
    private Usuario usuario;

    public PerfilFinanceiro() {
    }

    public PerfilFinanceiro(
            UUID id,
            TipoRenda tipoRenda,
            BigDecimal rendaMensal,
            BigDecimal gastosFixosMensais,
            BigDecimal metaEconomiaMensal,
            BigDecimal tetoGastosGlobal,
            PreferenciasNotificacao preferenciasNotificacao,
            Usuario usuario) {
        this.id = id;
        this.tipoRenda = tipoRenda;
        this.rendaMensal = rendaMensal;
        this.gastosFixosMensais = gastosFixosMensais;
        this.metaEconomiaMensal = metaEconomiaMensal;
        this.tetoGastosGlobal = tetoGastosGlobal;
        this.preferenciasNotificacao = preferenciasNotificacao != null
                ? preferenciasNotificacao
                : PreferenciasNotificacao.padrao();
        this.usuario = usuario;
    }

    public void atualizarRenda(BigDecimal novaRenda) {
        if (novaRenda == null || novaRenda.compareTo(BigDecimal.ZERO) < 0) {
            throw new IllegalArgumentException("A renda mensal não pode ser nula ou negativa.");
        }
        this.rendaMensal = novaRenda.setScale(2, RoundingMode.HALF_UP);
    }

    /**
     * RD01: A meta de economia mensal não pode ser superior à renda mensal cadastrada no perfil.
     */
    public boolean validarMetaEconomia() {
        if (rendaMensal == null || metaEconomiaMensal == null) {
            return false;
        }
        return metaEconomiaMensal.compareTo(BigDecimal.ZERO) >= 0
                && metaEconomiaMensal.compareTo(rendaMensal) <= 0;
    }

    /**
     * RD02: Teto global recomendado = Renda Mensal - Meta de Economia Mensal (mínimo 0,00).
     */
    public BigDecimal calcularTetoGlobalRecomendado() {
        BigDecimal renda = rendaMensal != null ? rendaMensal : BigDecimal.ZERO;
        BigDecimal meta = metaEconomiaMensal != null ? metaEconomiaMensal : BigDecimal.ZERO;
        BigDecimal diferenca = renda.subtract(meta);
        return (diferenca.compareTo(BigDecimal.ZERO) < 0 ? BigDecimal.ZERO : diferenca)
                .setScale(2, RoundingMode.HALF_UP);
    }

    /**
     * RF08: Saldo disponível = Renda do mês - Despesas até o momento.
     */
    public BigDecimal calcularSaldoDisponivel(BigDecimal totalGasto) {
        BigDecimal renda = rendaMensal != null ? rendaMensal : BigDecimal.ZERO;
        BigDecimal gasto = totalGasto != null ? totalGasto : BigDecimal.ZERO;
        return renda.subtract(gasto).setScale(2, RoundingMode.HALF_UP);
    }

    public UUID getId() {
        return id;
    }

    public void setId(UUID id) {
        this.id = id;
    }

    public TipoRenda getTipoRenda() {
        return tipoRenda;
    }

    public void setTipoRenda(TipoRenda tipoRenda) {
        this.tipoRenda = tipoRenda;
    }

    public BigDecimal getRendaMensal() {
        return rendaMensal;
    }

    public void setRendaMensal(BigDecimal rendaMensal) {
        this.rendaMensal = rendaMensal;
    }

    public BigDecimal getGastosFixosMensais() {
        return gastosFixosMensais;
    }

    public void setGastosFixosMensais(BigDecimal gastosFixosMensais) {
        this.gastosFixosMensais = gastosFixosMensais;
    }

    public BigDecimal getMetaEconomiaMensal() {
        return metaEconomiaMensal;
    }

    public void setMetaEconomiaMensal(BigDecimal metaEconomiaMensal) {
        this.metaEconomiaMensal = metaEconomiaMensal;
    }

    public BigDecimal getTetoGastosGlobal() {
        return tetoGastosGlobal;
    }

    public void setTetoGastosGlobal(BigDecimal tetoGastosGlobal) {
        this.tetoGastosGlobal = tetoGastosGlobal;
    }

    public PreferenciasNotificacao getPreferenciasNotificacao() {
        if (preferenciasNotificacao == null) {
            preferenciasNotificacao = PreferenciasNotificacao.padrao();
        }
        return preferenciasNotificacao;
    }

    public void setPreferenciasNotificacao(PreferenciasNotificacao preferenciasNotificacao) {
        this.preferenciasNotificacao = preferenciasNotificacao != null
                ? preferenciasNotificacao
                : PreferenciasNotificacao.padrao();
    }

    public Usuario getUsuario() {
        return usuario;
    }

    public void setUsuario(Usuario usuario) {
        this.usuario = usuario;
    }

    @Override
    public int hashCode() {
        final int prime = 31;
        int result = 1;
        result = prime * result + ((id == null) ? 0 : id.hashCode());
        return result;
    }

    @Override
    public boolean equals(Object obj) {
        if (this == obj) {
            return true;
        }
        if (obj == null || getClass() != obj.getClass()) {
            return false;
        }
        PerfilFinanceiro other = (PerfilFinanceiro) obj;
        if (id == null) {
            return other.id == null;
        }
        return id.equals(other.id);
    }
}
