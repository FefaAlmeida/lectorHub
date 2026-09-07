// Template do e-mail de redefinição de senha.
//
// Fica fora do controller porque HTML de e-mail é verboso e tem regras
// próprias: tabelas em vez de div (Outlook ignora boa parte do CSS de
// layout), estilo inline (clientes removem <style> do <head>) e largura
// fixa de 600px. As cores são as mesmas do front — vinho #4A0E17 sobre
// creme #F8F5F0, cantos de 10px (o token RAIO) —, então o e-mail parece
// vir do mesmo produto que a tela de login.

// Nome e e-mail vêm do cadastro, ou seja, são texto que o usuário digitou:
// escapamos antes de concatenar no HTML.
function escaparHtml(valor) {
    return String(valor)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function dataSolicitacao() {
    return new Date().toLocaleString('pt-BR', {
        timeZone: 'America/Sao_Paulo',
        dateStyle: 'short',
        timeStyle: 'short'
    });
}

const VINHO = '#4A0E17';
const CREME = '#F8F5F0';
const TAUPE = '#8C7A6B';
const TINTA = '#2B1D1F';
const CORPO = '#4A4542';
const SERIFADA = "Georgia,'Times New Roman',serif";
const SEM_SERIFA = 'Helvetica,Arial,sans-serif';

/**
 * Monta assunto, versão em texto puro e versão HTML do e-mail.
 * A versão em texto não é opcional: além dos clientes que só leem texto,
 * ela pesa a favor na filtragem de spam.
 */
export function montarEmailRedefinicaoSenha({ nome, email, link }) {
    const nomeSeguro = escaparHtml(nome);
    const emailSeguro = escaparHtml(email);
    const linkSeguro = escaparHtml(link);
    const solicitadoEm = dataSolicitacao();

    const assunto = 'Seu link para criar uma nova senha';

    const texto = [
        `Olá, ${nome}`,
        '',
        `Recebemos uma solicitação para redefinir a senha da conta ${email}.`,
        'Acesse o endereço abaixo para criar uma nova senha:',
        '',
        link,
        '',
        'Ficha do link',
        'Válido por: 15 minutos',
        'Usos: 1 (uso único)',
        `Solicitado em: ${solicitadoEm}`,
        '',
        'Não foi você? Ignore este e-mail: sua senha atual continua valendo e',
        'ninguém acessa sua conta com este link.',
        '',
        'LectorHub · Biblioteca digital',
        'Mensagem automática. Não responda a este e-mail.'
    ].join('\n');

    const html = `<div style="display:none;max-height:0;overflow:hidden;opacity:0;mso-hide:all;font-size:1px;line-height:1px;color:${CREME};">Expira em 15 minutos e vale para um único uso.&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:${CREME};margin:0;padding:32px 12px;">
  <tr>
    <td align="center" style="padding:0;">

      <table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" style="width:600px;max-width:600px;">

        <tr>
          <td style="padding:0 4px 16px 4px;">
            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
              <tr>
                <td align="left" style="font-family:${SERIFADA};font-size:22px;line-height:28px;color:${VINHO};letter-spacing:0.2px;">
                  Lector<span style="font-style:italic;">Hub</span>
                </td>
                <td align="right" style="font-family:${SEM_SERIFA};font-size:11px;line-height:28px;color:${TAUPE};letter-spacing:1.4px;text-transform:uppercase;">
                  Biblioteca digital
                </td>
              </tr>
            </table>
          </td>
        </tr>

        <tr>
          <td style="background-color:#FFFFFF;border:1px solid #E6DCD0;border-radius:10px;">

            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
              <tr>
                <td style="background-color:${VINHO};border-radius:10px 10px 0 0;height:4px;line-height:4px;font-size:0;">&nbsp;</td>
              </tr>
            </table>

            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
              <tr>
                <td style="padding:36px 40px 8px 40px;font-family:${SEM_SERIFA};font-size:11px;line-height:16px;color:${TAUPE};letter-spacing:1.4px;text-transform:uppercase;">
                  Segurança da conta
                </td>
              </tr>
              <tr>
                <td style="padding:0 40px 0 40px;font-family:${SERIFADA};font-size:26px;line-height:34px;color:${TINTA};">
                  Olá, ${nomeSeguro}
                </td>
              </tr>
              <tr>
                <td style="padding:14px 40px 0 40px;font-family:${SEM_SERIFA};font-size:15px;line-height:24px;color:${CORPO};">
                  Recebemos uma solicitação para redefinir a senha da conta
                  <span style="color:${TINTA};font-weight:bold;">${emailSeguro}</span>.
                  Use o botão abaixo para criar uma nova senha.
                </td>
              </tr>

              <tr>
                <td style="padding:28px 40px 0 40px;">
                  <!--[if mso]>
                  <v:roundrect xmlns:v="urn:schemas-microsoft-com:vml" xmlns:w="urn:schemas-microsoft-com:office:word" href="${linkSeguro}" style="height:50px;v-text-anchor:middle;width:230px;" arcsize="20%" strokecolor="${VINHO}" fillcolor="${VINHO}">
                    <w:anchorlock/>
                    <center style="color:#FFFFFF;font-family:${SEM_SERIFA};font-size:15px;font-weight:bold;">Criar nova senha</center>
                  </v:roundrect>
                  <![endif]-->
                  <!--[if !mso]><!-- -->
                  <a href="${linkSeguro}"
                     style="display:inline-block;background-color:${VINHO};color:#FFFFFF;font-family:${SEM_SERIFA};font-size:15px;font-weight:bold;line-height:20px;text-decoration:none;padding:15px 30px;border-radius:10px;">
                    Criar nova senha
                  </a>
                  <!--<![endif]-->
                </td>
              </tr>

              <tr>
                <td style="padding:28px 40px 0 40px;">
                  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:${CREME};border:1px dashed #D8C6C9;border-radius:10px;">
                    <tr>
                      <td style="padding:16px 18px 10px 18px;font-family:${SEM_SERIFA};font-size:10px;line-height:14px;color:${TAUPE};letter-spacing:1.4px;text-transform:uppercase;">
                        Ficha do link
                      </td>
                    </tr>
                    <tr>
                      <td style="padding:0 18px 16px 18px;">
                        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                          <tr>
                            <td style="padding:3px 0;font-family:${SEM_SERIFA};font-size:13px;line-height:20px;color:${TAUPE};">Válido por</td>
                            <td align="right" style="padding:3px 0;font-family:${SEM_SERIFA};font-size:13px;line-height:20px;color:${TINTA};font-weight:bold;">15 minutos</td>
                          </tr>
                          <tr>
                            <td style="padding:3px 0;font-family:${SEM_SERIFA};font-size:13px;line-height:20px;color:${TAUPE};">Usos</td>
                            <td align="right" style="padding:3px 0;font-family:${SEM_SERIFA};font-size:13px;line-height:20px;color:${TINTA};font-weight:bold;">1 (uso único)</td>
                          </tr>
                          <tr>
                            <td style="padding:3px 0;font-family:${SEM_SERIFA};font-size:13px;line-height:20px;color:${TAUPE};">Solicitado em</td>
                            <td align="right" style="padding:3px 0;font-family:${SEM_SERIFA};font-size:13px;line-height:20px;color:${TINTA};font-weight:bold;">${solicitadoEm}</td>
                          </tr>
                        </table>
                      </td>
                    </tr>
                  </table>
                </td>
              </tr>

              <tr>
                <td style="padding:24px 40px 0 40px;font-family:${SEM_SERIFA};font-size:13px;line-height:20px;color:${TAUPE};">
                  O botão não funcionou? Copie e cole este endereço no navegador:<br>
                  <a href="${linkSeguro}" style="color:${VINHO};text-decoration:underline;word-break:break-all;">${linkSeguro}</a>
                </td>
              </tr>

              <tr>
                <td style="padding:28px 40px 0 40px;">
                  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                    <tr><td style="height:1px;line-height:1px;font-size:0;background-color:#EFEBE3;">&nbsp;</td></tr>
                  </table>
                </td>
              </tr>

              <tr>
                <td style="padding:20px 40px 36px 40px;font-family:${SEM_SERIFA};font-size:13px;line-height:20px;color:${TAUPE};">
                  Não foi você? Ignore este e-mail: sua senha atual continua valendo e ninguém acessa sua conta com este link.
                </td>
              </tr>
            </table>

          </td>
        </tr>

        <tr>
          <td style="padding:20px 4px 0 4px;font-family:${SEM_SERIFA};font-size:12px;line-height:18px;color:${TAUPE};">
            LectorHub &middot; Biblioteca digital<br>
            Mensagem automática enviada para ${emailSeguro}. Não responda a este e-mail.
          </td>
        </tr>

      </table>

    </td>
  </tr>
</table>`;

    return { assunto, texto, html };
}
