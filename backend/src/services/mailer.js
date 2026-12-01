export async function sendPasswordResetEmail({ to, resetUrl }) {
  const fromEmail =
    process.env.MAIL_FROM ||
    process.env.FROM_EMAIL ||
    "no-reply@lgbttp-club.vercel.app";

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
      sender: { name: "LGBTTP Club", email: fromEmail },
      to: [{ email: to }],
      subject: "Recuperação de senha",
      textContent: `Acesse o link para redefinir sua senha (válido por 15 minutos): ${resetUrl}`,
      htmlContent: `
        <p>Recebemos um pedido para redefinir a senha da sua conta.</p>
        <p><a href="${resetUrl}">Clique aqui para criar uma nova senha</a></p>
        <p>Este link expira em 15 minutos. Se você não solicitou, ignore este e-mail.</p>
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
