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

export async function sendPasswordResetEmail({ to, resetUrl }) {
  const fromEmail =
    process.env.MAIL_FROM ||
    process.env.FROM_EMAIL ||
    "no-reply@lgbttp-club.vercel.app";

  const transporter = createTransporter();

  if (!transporter) {
    console.log(`[DEV MAIL] Link de recuperação para ${to}: ${resetUrl}`);
    return;
  }

  await transporter.sendMail({
    from: `"LGBTTP Club" <${fromEmail}>`,
    to,
    subject: "Recuperação de senha",
    text: `Acesse o link para redefinir sua senha (válido por 15 minutos): ${resetUrl}`,
    html: `
      <p>Recebemos um pedido para redefinir a senha da sua conta.</p>
      <p><a href="${resetUrl}">Clique aqui para criar uma nova senha</a></p>
      <p>Este link expira em 15 minutos. Se você não solicitou, ignore este e-mail.</p>
    `,
  });
}
