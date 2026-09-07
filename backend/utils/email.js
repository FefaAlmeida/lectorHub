import nodemailer from 'nodemailer';

// Interruptor geral do envio de e-mails.
// Enquanto as variáveis de SMTP não estiverem no .env, deixe EMAIL_ENABLED
// ausente (ou 'false'): a API sobe normalmente e as rotas continuam
// funcionando — o e-mail apenas não sai, é registrado no console.
export function emailHabilitado() {
    return process.env.EMAIL_ENABLED === 'true';
}

// Criado sob demanda: em ESM os imports rodam antes do dotenv.config() do
// app.js, então ler process.env no topo do módulo devolveria undefined.
let transporter = null;

function obterTransporter() {
    if (!transporter) {
        const porta = Number(process.env.EMAIL_PORT) || 587;

        transporter = nodemailer.createTransport({
            host: process.env.EMAIL_HOST,
            port: porta,
            secure: porta === 465,
            auth: {
                user: process.env.EMAIL_USER,
                pass: process.env.EMAIL_PASS
            },
            // Rede que bloqueia a porta SMTP (escola, empresa) costuma
            // descartar os pacotes em silêncio em vez de recusar a conexão.
            // Sem estes limites o nodemailer espera os padrões dele — 2min
            // para conectar e 10min de socket — antes de desistir.
            connectionTimeout: 5000,
            greetingTimeout: 5000,
            socketTimeout: 15000
        });
    }

    return transporter;
}

/**
 * Envia um e-mail via SMTP.
 * Retorna { enviado: false } quando o envio está desabilitado pela flag —
 * nesse caso o conteúdo é impresso no console (útil para copiar links em dev).
 * Lança exceção se o SMTP falhar.
 */
export async function enviarEmail({ para, assunto, texto, html }) {
    if (!emailHabilitado()) {
        console.log('--- [E-MAIL DESABILITADO] EMAIL_ENABLED != true ---');
        console.log(`Para: ${para}`);
        console.log(`Assunto: ${assunto}`);
        console.log(texto);
        console.log('---------------------------------------------------');
        return { enviado: false };
    }

    await obterTransporter().sendMail({
        from: process.env.EMAIL_FROM || 'LectorHub <nao-responda@lectorhub.com.br>',
        to: para,
        subject: assunto,
        text: texto,
        html
    });

    return { enviado: true };
}

/**
 * Dispara o envio sem segurar quem chamou.
 * Esperar o SMTP trava a resposta HTTP — e, com ela, a tela do usuário —
 * pelo tempo do timeout sempre que a rede bloqueia a porta. Como a resposta
 * da API é a mesma com ou sem envio (não revelamos se o e-mail existe), não
 * há motivo para esperar: a falha vai só para o console do backend.
 */
export function enviarEmailEmSegundoPlano(mensagem) {
    enviarEmail(mensagem).catch((erroEnvio) => {
        console.error('Erro ao enviar e-mail:', erroEnvio);
    });
}
