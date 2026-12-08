package com.budgeit.entity;

import java.util.Objects;

import jakarta.persistence.Column;
import jakarta.persistence.Embeddable;

@Embeddable
public class PreferenciasNotificacao {

    @Column(name = "alerta_teto_80", nullable = false)
    private boolean alertaTeto80 = true;

    @Column(name = "alerta_teto_90", nullable = false)
    private boolean alertaTeto90 = true;

    @Column(name = "alerta_teto_100", nullable = false)
    private boolean alertaTeto100 = true;

    @Column(name = "notificacao_excesso_teto", nullable = false)
    private boolean notificacaoExcessoTeto = true;

    @Column(name = "alerta_limite_categoria", nullable = false)
    private boolean alertaLimiteCategoria = true;

    public PreferenciasNotificacao() {
    }

    public PreferenciasNotificacao(
            boolean alertaTeto80,
            boolean alertaTeto90,
            boolean alertaTeto100,
            boolean notificacaoExcessoTeto,
            boolean alertaLimiteCategoria) {
        this.alertaTeto80 = alertaTeto80;
        this.alertaTeto90 = alertaTeto90;
        this.alertaTeto100 = alertaTeto100;
        this.notificacaoExcessoTeto = notificacaoExcessoTeto;
        this.alertaLimiteCategoria = alertaLimiteCategoria;
    }

    public static PreferenciasNotificacao padrao() {
        return new PreferenciasNotificacao(true, true, true, true, true);
    }

    public boolean isAlertaTeto80() {
        return alertaTeto80;
    }

    public void setAlertaTeto80(boolean alertaTeto80) {
        this.alertaTeto80 = alertaTeto80;
    }

    public boolean isAlertaTeto90() {
        return alertaTeto90;
    }

    public void setAlertaTeto90(boolean alertaTeto90) {
        this.alertaTeto90 = alertaTeto90;
    }

    public boolean isAlertaTeto100() {
        return alertaTeto100;
    }

    public void setAlertaTeto100(boolean alertaTeto100) {
        this.alertaTeto100 = alertaTeto100;
    }

    public boolean isNotificacaoExcessoTeto() {
        return notificacaoExcessoTeto;
    }

    public void setNotificacaoExcessoTeto(boolean notificacaoExcessoTeto) {
        this.notificacaoExcessoTeto = notificacaoExcessoTeto;
    }

    public boolean isAlertaLimiteCategoria() {
        return alertaLimiteCategoria;
    }

    public void setAlertaLimiteCategoria(boolean alertaLimiteCategoria) {
        this.alertaLimiteCategoria = alertaLimiteCategoria;
    }

    @Override
    public int hashCode() {
        return Objects.hash(
                alertaTeto80,
                alertaTeto90,
                alertaTeto100,
                notificacaoExcessoTeto,
                alertaLimiteCategoria);
    }

    @Override
    public boolean equals(Object obj) {
        if (this == obj) {
            return true;
        }
        if (!(obj instanceof PreferenciasNotificacao other)) {
            return false;
        }
        return alertaTeto80 == other.alertaTeto80
                && alertaTeto90 == other.alertaTeto90
                && alertaTeto100 == other.alertaTeto100
                && notificacaoExcessoTeto == other.notificacaoExcessoTeto
                && alertaLimiteCategoria == other.alertaLimiteCategoria;
    }
}
