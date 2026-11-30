import { Router } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { pool } from "../db.js";
import {
  validateRegister,
  validateLogin,
  validateForgotPassword,
  validateResetPassword,
} from "../validators/auth.js";
import { authRequired } from "../middleware/auth.js";
import { sendPasswordResetEmail } from "../services/mailer.js";
import { randomBytes, createHash } from "node:crypto";

const router = Router();

const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

function parseExpiresInMs(value) {
  if (!value) return SEVEN_DAYS_MS;
  if (/^\d+$/.test(String(value))) {
    return Number(value) * 1000;
  }
  const match = String(value)
    .trim()
    .match(/^(\d+)([smhd])$/i);
  if (!match) return SEVEN_DAYS_MS;
  const amount = Number(match[1]);
  const unit = match[2].toLowerCase();
  const multipliers = {
    s: 1000,
    m: 60 * 1000,
    h: 60 * 60 * 1000,
    d: 24 * 60 * 60 * 1000,
  };
  return amount * multipliers[unit];
}

function getCookieOptions() {
  const isProd = process.env.NODE_ENV === "production";
  const expiresIn = process.env.JWT_EXPIRES_IN || "7d";
  return {
    httpOnly: true,
    secure: isProd,
    sameSite: "lax",
    maxAge: parseExpiresInMs(expiresIn),
  };
}

function signAuthToken(userId) {
  if (!process.env.JWT_SECRET) {
    throw new Error("JWT_SECRET não configurado no ambiente");
  }
  return jwt.sign({ sub: userId }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || "7d",
  });
}

// --- REGISTRO ---
router.post("/register", async (req, res) => {
  const validation = validateRegister(req.body);
  if (!validation.ok) {
    return res.status(400).json({ errors: validation.errors });
  }

  const name = validation.data.name.trim();
  const email = validation.data.email.trim().toLowerCase();
  const { password } = validation.data;

  try {
    const userExists = await pool.query(
      "SELECT id FROM users WHERE lower(email) = $1",
      [email],
    );
    if (userExists.rowCount > 0) {
      return res.status(409).json({ error: "Este email já está cadastrado" });
    }

    const passwordHash = await bcrypt.hash(password, 10);

    const result = await pool.query(
      `INSERT INTO users (name, email, password_hash)
       VALUES ($1, $2, $3)
       RETURNING id, name, email, created_at`,
      [name, email, passwordHash],
    );

    const newUser = result.rows[0];
    const token = signAuthToken(newUser.id);

    res.cookie("token", token, getCookieOptions());
    return res.status(201).json({ user: newUser });
  } catch (err) {
    if (err.code === "23505") {
      return res.status(409).json({ error: "Este email já está cadastrado" });
    }
    console.error(err);
    return res.status(500).json({ error: "Erro interno no servidor" });
  }
});

// --- LOGIN ---
router.post("/login", async (req, res) => {
  const validation = validateLogin(req.body);
  if (!validation.ok) {
    return res.status(400).json({ errors: validation.errors });
  }

  const email = validation.data.email.trim().toLowerCase();
  const { password } = validation.data;

  try {
    const result = await pool.query(
      "SELECT id, name, email, password_hash FROM users WHERE lower(email) = $1",
      [email],
    );

    if (result.rowCount === 0) {
      return res.status(401).json({ error: "Email ou senha incorretos" });
    }

    const user = result.rows[0];

    const passwordMatch = await bcrypt.compare(password, user.password_hash);
    if (!passwordMatch) {
      return res.status(401).json({ error: "Email ou senha incorretos" });
    }

    const token = signAuthToken(user.id);
    const { password_hash, ...userWithoutPassword } = user;

    res.cookie("token", token, getCookieOptions());
    return res.json({ user: userWithoutPassword });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Erro interno no servidor" });
  }
});

// --- LOGOUT ---
router.post("/logout", (req, res) => {
  const isProd = process.env.NODE_ENV === "production";
  res.clearCookie("token", {
    httpOnly: true,
    secure: isProd,
    sameSite: "lax",
  });
  return res.status(204).end();
});

// --- ME (usuário logado) ---
router.get("/me", authRequired, async (req, res) => {
  try {
    const result = await pool.query(
      "SELECT id, name, email, created_at FROM users WHERE id = $1",
      [req.user.id],
    );

    if (result.rowCount === 0) {
      return res.status(404).json({ error: "Usuário não encontrado" });
    }

    return res.json({ user: result.rows[0] });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Erro interno no servidor" });
  }
});

function hashResetToken(rawToken) {
  return createHash("sha256").update(rawToken).digest("hex");
}

function getFrontendBaseUrl() {
  const raw = process.env.FRONTEND_URL || "http://localhost:5173";
  return raw.replace(/\/+$/, "");
}

// --- ESQUECI MINHA SENHA ---
router.post("/forgot-password", async (req, res) => {
  const validation = validateForgotPassword(req.body);
  if (!validation.ok) {
    return res.status(400).json({ errors: validation.errors });
  }

  const email = validation.data.email;
  const genericMessage = {
    message:
      "Se este email estiver cadastrado, enviaremos um link de recuperação de senha.",
  };

  try {
    const userResult = await pool.query(
      "SELECT id, email FROM users WHERE lower(email) = $1",
      [email],
    );

    if (userResult.rowCount === 0) {
      return res.json(genericMessage);
    }

    const user = userResult.rows[0];
    const rawToken = randomBytes(32).toString("hex");
    const tokenHash = hashResetToken(rawToken);

    await pool.query(
      `DELETE FROM password_reset_tokens
       WHERE user_id = $1 AND used_at IS NULL`,
      [user.id],
    );

    await pool.query(
      `INSERT INTO password_reset_tokens (user_id, token_hash, expires_at)
       VALUES ($1, $2, NOW() + interval '15 minutes')`,
      [user.id, tokenHash],
    );

    const resetUrl = `${getFrontendBaseUrl()}/reset-password?token=${rawToken}`;
    await sendPasswordResetEmail({ to: user.email, resetUrl });

    return res.json(genericMessage);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Erro interno no servidor" });
  }
});

// --- REDEFINIR SENHA ---
router.post("/reset-password", async (req, res) => {
  const validation = validateResetPassword(req.body);
  if (!validation.ok) {
    return res.status(400).json({ errors: validation.errors });
  }

  const { token, password } = validation.data;
  const tokenHash = hashResetToken(token);
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const tokenResult = await client.query(
      `SELECT id, user_id
       FROM password_reset_tokens
       WHERE token_hash = $1
         AND used_at IS NULL
         AND expires_at > NOW()
       FOR UPDATE`,
      [tokenHash],
    );

    if (tokenResult.rowCount === 0) {
      await client.query("ROLLBACK");
      return res
        .status(400)
        .json({ error: "Link de recuperação inválido ou expirado" });
    }

    const resetRow = tokenResult.rows[0];
    const passwordHash = await bcrypt.hash(password, 10);

    await client.query("UPDATE users SET password_hash = $1 WHERE id = $2", [
      passwordHash,
      resetRow.user_id,
    ]);

    await client.query(
      "UPDATE password_reset_tokens SET used_at = NOW() WHERE id = $1",
      [resetRow.id],
    );

    await client.query("COMMIT");
    return res.json({ message: "Senha redefinida com sucesso" });
  } catch (err) {
    await client.query("ROLLBACK");
    console.error(err);
    return res.status(500).json({ error: "Erro interno no servidor" });
  } finally {
    client.release();
  }
});

export default router;
