import { useState } from "react";
import { Link } from "react-router-dom";
import { authApi } from "../api/client";

export default function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setMessage("");
    setSubmitting(true);

    try {
      const data = await authApi.forgotPassword({ email });
      setMessage(
        data?.message ||
          "Se este email estiver cadastrado, enviaremos um link de recuperação de senha.",
      );
    } catch (err) {
      setError(err.message || "Erro ao solicitar recuperação de senha");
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

        <h1 className="text-2xl font-bold text-gray-900 mb-2">
          Recuperar senha
        </h1>
        <p className="text-sm text-gray-600 text-center mb-6">
          Informe seu email para receber o link de redefinição.
        </p>

        {error && (
          <p className="text-red-600 text-sm mb-4 text-center">{error}</p>
        )}
        {message && (
          <p className="text-green-700 text-sm mb-4 text-center">{message}</p>
        )}

        <div className="w-full space-y-4">
          <input
            type="email"
            aria-label="Email"
            autoComplete="email"
            placeholder="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-violet-500 focus:border-violet-500"
            required
          />

          <button
            type="submit"
            disabled={submitting}
            className="w-full bg-violet-600 text-white py-2.5 rounded-lg hover:bg-violet-700 disabled:opacity-50 font-medium transition-colors shadow-sm mt-2"
          >
            {submitting ? "Enviando..." : "Enviar link"}
          </button>
        </div>

        <p className="text-sm text-gray-600 mt-6">
          Lembrou a senha?{" "}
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
