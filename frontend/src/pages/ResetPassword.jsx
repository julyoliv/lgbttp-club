import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { authApi } from "../api/client";
import PasswordInput from "../components/PasswordInput";

export default function ResetPassword() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const token = searchParams.get("token") || "";

  const [form, setForm] = useState({ password: "", confirmPassword: "" });
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  function update(field, value) {
    setForm((f) => ({ ...f, [field]: value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");

    if (!token) {
      setError("Token de recuperação ausente ou inválido.");
      return;
    }

    if (form.password !== form.confirmPassword) {
      setError("As senhas não coincidem");
      return;
    }

    setSubmitting(true);
    try {
      await authApi.resetPassword({
        token,
        password: form.password,
        confirmPassword: form.confirmPassword,
      });
      navigate("/login", {
        replace: true,
        state: { message: "Senha redefinida com sucesso. Faça login." },
      });
    } catch (err) {
      setError(err.message || "Erro ao redefinir senha");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <form
        onSubmit={handleSubmit}
        className="bg-white p-8 rounded-xl shadow-sm border border-gray-200 w-full max-w-sm flex flex-col items-center"
      >
        <img
          src="/icon.png"
          alt="Logo"
          className="w-16 h-16 object-contain mb-4"
        />

        <h1 className="text-2xl font-bold text-gray-900 mb-6">Nova senha</h1>

        {error && (
          <p className="text-red-600 text-sm mb-4 text-center">{error}</p>
        )}

        <div className="w-full space-y-4">
          <PasswordInput
            aria-label="Nova senha"
            autoComplete="new-password"
            placeholder="Nova senha (mín. 8 caracteres)"
            value={form.password}
            onChange={(e) => update("password", e.target.value)}
            required
            minLength={8}
          />
          <PasswordInput
            aria-label="Confirmar nova senha"
            autoComplete="new-password"
            placeholder="Confirmar nova senha"
            value={form.confirmPassword}
            onChange={(e) => update("confirmPassword", e.target.value)}
            showLabel="Mostrar confirmação de senha"
            hideLabel="Ocultar confirmação de senha"
            required
            minLength={8}
          />

          <button
            type="submit"
            disabled={submitting}
            className="w-full bg-violet-600 text-white py-2.5 rounded-lg hover:bg-violet-700 disabled:opacity-50 font-medium transition-colors shadow-sm mt-2"
          >
            {submitting ? "Salvando..." : "Redefinir senha"}
          </button>
        </div>

        <p className="text-sm text-gray-600 mt-6">
          <Link
            to="/login"
            className="text-violet-600 font-medium hover:text-violet-700 hover:underline"
          >
            Voltar para o login
          </Link>
        </p>
      </form>
    </div>
  );
}
