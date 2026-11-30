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
  const transporter = createTransporter();
  const from = process.env.MAIL_FROM || '"lgbttp-club" <no-reply@lgbttp.club>';

  if (!transporter) {
    console.info(`[DEV MAIL] Link de recuperação para ${to}: ${resetUrl}`);
    return;
  }

  await transporter.sendMail({
    from,
    to,
    subject: "Recuperação de senha",
    text: `Você solicitou a redefinição de senha. Acesse o link (válido por 15 minutos): ${resetUrl}`,
    html: `
      <p>Você solicitou a redefinição de senha.</p>
      <p><a href="${resetUrl}">Clique aqui para criar uma nova senha</a> (válido por 15 minutos).</p>
      <p>Se você não solicitou essa alteração, ignore este e-mail.</p>
    `,
  });
}
