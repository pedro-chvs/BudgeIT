package com.budgeit.service;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.MailException;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;
import org.springframework.web.util.UriComponentsBuilder;

import com.budgeit.enums.TipoToken;

@Service
public class EmailService {

    private static final Logger LOGGER = LoggerFactory.getLogger(EmailService.class);

    private static final String ASSUNTO_CONFIRMACAO_CADASTRO = "BudgeIT - Código de confirmação de cadastro";
    private static final String ASSUNTO_REDEFINICAO_SENHA = "BudgeIT - Redefinição de senha";
    private static final String CAMINHO_REDEFINIR_SENHA = "/redefinir-senha";
    private static final String PARAMETRO_TOKEN = "token";

    private final ObjectProvider<JavaMailSender> mailSenderProvider;
    private final String mailUsername;
    private final String mailPassword;
    private final String mailFrom;
    private final String frontendUrl;

    public EmailService(
            ObjectProvider<JavaMailSender> mailSenderProvider,
            @Value("${spring.mail.username:}") String mailUsername,
            @Value("${spring.mail.password:}") String mailPassword,
            @Value("${app.mail.from:}") String mailFrom,
            @Value("${app.frontend.url:http://localhost:4200}") String frontendUrl) {
        this.mailSenderProvider = mailSenderProvider;
        this.mailUsername = mailUsername;
        this.mailPassword = mailPassword;
        this.mailFrom = mailFrom;
        this.frontendUrl = frontendUrl;
    }

    public void enviarCodigoConfirmacaoCadastro(String destinatario, String codigo) {
        String corpo = "Olá!\n\n"
                + "Seu código de confirmação de cadastro no BudgeIT é:\n\n"
                + codigo + "\n\n"
                + "Este código é válido por 24 horas.\n"
                + "Se você não solicitou este cadastro, ignore este e-mail.\n\n"
                + "Equipe BudgeIT";

        enviarOuLogarFallback(
                TipoToken.CONFIRMACAO_EMAIL,
                destinatario,
                ASSUNTO_CONFIRMACAO_CADASTRO,
                corpo,
                codigo,
                null);
    }

    public void enviarLinkRedefinicaoSenha(String destinatario, String token) {
        String linkRedefinicao = montarLinkRedefinicaoSenha(token);
        String corpo = "Olá!\n\n"
                + "Recebemos uma solicitação para redefinir a senha da sua conta no BudgeIT.\n\n"
                + "Acesse o link abaixo para criar uma nova senha:\n"
                + linkRedefinicao + "\n\n"
                + "Este link é válido por 1 hora.\n"
                + "Se você não solicitou a redefinição de senha, ignore este e-mail.\n\n"
                + "Equipe BudgeIT";

        enviarOuLogarFallback(
                TipoToken.REDEFINICAO_SENHA,
                destinatario,
                ASSUNTO_REDEFINICAO_SENHA,
                corpo,
                token,
                linkRedefinicao);
    }

    private String montarLinkRedefinicaoSenha(String token) {
        String baseUrl = frontendUrl.trim().replaceAll("/+$", "");
        return UriComponentsBuilder.fromUriString(baseUrl)
                .path(CAMINHO_REDEFINIR_SENHA)
                .queryParam(PARAMETRO_TOKEN, token)
                .encode()
                .toUriString();
    }

    private void enviarOuLogarFallback(
            TipoToken tipoToken,
            String destinatario,
            String assunto,
            String corpo,
            String valorToken,
            String link) {
        if (!isSmtpConfigurado()) {
            logarFallbackConsole(tipoToken, destinatario, valorToken, link);
            return;
        }

        JavaMailSender mailSender = mailSenderProvider.getIfAvailable();
        if (mailSender == null) {
            logarFallbackConsole(tipoToken, destinatario, valorToken, link);
            return;
        }

        SimpleMailMessage mensagem = new SimpleMailMessage();
        mensagem.setFrom(obterRemetente());
        mensagem.setTo(destinatario);
        mensagem.setSubject(assunto);
        mensagem.setText(corpo);

        try {
            mailSender.send(mensagem);
            LOGGER.info("[BUDGEIT-EMAIL] E-mail ({}) enviado para {}", tipoToken, destinatario);
        } catch (MailException ex) {
            LOGGER.error(
                    "[BUDGEIT-EMAIL] Erro ao enviar e-mail ({}) para {}: {}",
                    tipoToken,
                    destinatario,
                    ex.getMessage(),
                    ex);
        }
    }

    private boolean isSmtpConfigurado() {
        return mailUsername != null
                && !mailUsername.isBlank()
                && mailPassword != null
                && !mailPassword.isBlank()
                && mailSenderProvider.getIfAvailable() != null;
    }

    private String obterRemetente() {
        if (mailFrom != null && !mailFrom.isBlank()) {
            return mailFrom.trim();
        }
        return mailUsername.trim();
    }

    private void logarFallbackConsole(
            TipoToken tipoToken,
            String destinatario,
            String valorToken,
            String link) {
        if (link != null && !link.isBlank()) {
            LOGGER.info(
                    "[BUDGEIT-EMAIL] Tipo={} | Destinatario={} | Token={} | Link={}",
                    tipoToken,
                    destinatario,
                    valorToken,
                    link);
            return;
        }
        LOGGER.info(
                "[BUDGEIT-EMAIL] Tipo={} | Destinatario={} | Token={}",
                tipoToken,
                destinatario,
                valorToken);
    }
}
