export async function sendPasswordResetEmail({ to, resetUrl }) {
  const baseUrl = (
    process.env.FRONTEND_URL || "https://lgbttp-club.vercel.app"
  ).replace(/\/+$/, "");

  const fromEmail =
    process.env.MAIL_FROM ||
    process.env.FROM_EMAIL ||
    "no-reply@lgbttp-club.vercel.app";

  const iconUrl = `${baseUrl}/icon.png`;

  if (!process.env.BREVO_API_KEY) {
    console.log(`[DEV MAIL] Link de recuperação para ${to}: ${resetUrl}`);
    return;
  }

  const response = await fetch("https://api.brevo.com/v3/smtp/email", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "api-key": process.env.BREVO_API_KEY,
    },
    body: JSON.stringify({
      sender: { name: "LGBTs também podem", email: fromEmail },
      to: [{ email: to }],
      subject: "Recuperação de senha — LGBTs também podem",
      textContent:
        `LGBTs também podem\n\n` +
        `Recebemos um pedido para redefinir a senha da sua conta.\n` +
        `Acesse o link abaixo para criar uma nova senha (válido por 15 minutos):\n${resetUrl}\n\n` +
        `Se você não solicitou essa alteração, ignore este e-mail.`,
      htmlContent: `
<!DOCTYPE html>
<html lang="pt-BR">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Recuperação de senha</title>
  </head>
  <body style="margin:0;padding:0;background-color:#f4f4f6;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#18181b;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#f4f4f6;padding:32px 16px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:440px;background-color:#ffffff;border-radius:16px;border:1px solid #e4e4e7;box-shadow:0 4px 20px rgba(0,0,0,0.06);overflow:hidden;">
            <tr>
              <td align="center" style="padding:32px 28px 12px 28px;">
                <img
                  src="${iconUrl}"
                  alt="LGBTs também podem"
                  width="64"
                  height="64"
                  style="display:block;width:64px;height:64px;border:0;outline:none;text-decoration:none;image-rendering:pixelated;"
                />
                <p style="margin:12px 0 0 0;font-size:13px;font-weight:700;letter-spacing:0.04em;text-transform:uppercase;color:#7c3aed;">
                  LGBTs também podem
                </p>
                <h1 style="margin:8px 0 0 0;font-size:22px;font-weight:700;line-height:1.3;color:#111827;">
                  Recuperar senha
                </h1>
              </td>
            </tr>
            <tr>
              <td align="center" style="padding:8px 28px 24px 28px;">
                <p style="margin:0 0 24px 0;font-size:15px;line-height:1.6;color:#52525b;">
                  Recebemos um pedido para redefinir a senha da sua conta. Clique no botão abaixo para criar uma nova senha:
                </p>
                <table role="presentation" cellpadding="0" cellspacing="0" width="100%">
                  <tr>
                    <td align="center">
                      <a
                        href="${resetUrl}"
                        target="_blank"
                        style="display:inline-block;background-color:#7c3aed;color:#ffffff;font-size:15px;font-weight:600;text-decoration:none;padding:13px 28px;border-radius:10px;"
                      >
                        Criar nova senha
                      </a>
                    </td>
                  </tr>
                </table>
                <p style="margin:24px 0 0 0;font-size:13px;line-height:1.5;color:#71717a;">
                  Este link expira em <strong>15 minutos</strong>. Se você não solicitou a redefinição, pode ignorar este e-mail com segurança.
                </p>
              </td>
            </tr>
            <tr>
              <td style="padding:16px 28px 24px 28px;border-top:1px solid #f4f4f5;background-color:#fafafa;">
                <p style="margin:0 0 6px 0;font-size:12px;color:#71717a;text-align:center;">
                  Se o botão não funcionar, copie e cole este link no navegador:
                </p>
                <p style="margin:0;font-size:11px;line-height:1.4;color:#7c3aed;word-break:break-all;text-align:center;">
                  <a href="${resetUrl}" style="color:#7c3aed;text-decoration:underline;">${resetUrl}</a>
                </p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>
      `,
    }),
  });

  if (!response.ok) {
    const details = await response.text();
    throw new Error(
      `Falha ao enviar e-mail via Brevo API (${response.status}): ${details}`,
    );
  }
}
