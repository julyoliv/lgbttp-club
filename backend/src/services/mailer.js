import nodemailer from "nodemailer";

function createTransporter() {
  if (!process.env.SMTP_HOST) {
    return null;
  }

  return nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT || 587),
    secure: process.env.SMTP_SECURE === "true",
    auth:
      process.env.SMTP_USER && process.env.SMTP_PASS
        ? {
            user: process.env.SMTP_USER,
            pass: process.env.SMTP_PASS,
          }
        : undefined,
  });
}

export async function sendPasswordResetEmail(toEmail, rawToken) {
  const baseUrl = (
    process.env.FRONTEND_URL || "https://lgbttp-club.vercel.app"
  ).replace(/\/$/, "");
  const fromEmail = process.env.FROM_EMAIL;
  const resetUrl = `${baseUrl}/redefinir-senha?token=${encodeURIComponent(rawToken)}`;

  await transporter.sendMail({
    from: `"LGBTTP Club" <${fromEmail}>`,
    to: toEmail,
    subject: "Recuperação de senha",
    text: `Acesse o link para redefinir sua senha (válido por 15 minutos): ${resetUrl}`,
    html: `
      <p>Recebemos um pedido para redefinir a senha da sua conta.</p>
      <p><a href="${resetUrl}">Clique aqui para criar uma nova senha</a></p>
      <p>Este link expira em 15 minutos. Se você não solicitou, ignore este e-mail.</p>
    `,
  });
}
