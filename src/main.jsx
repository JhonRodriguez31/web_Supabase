
import { StrictMode, useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { supabaseClient } from "./lib/supabaseClient.js";
import App from "./App.jsx";
import "./index.css";

function AccesoBiomedico() {
  const [session, setSession] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [verPassword, setVerPassword] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let activo = true;

    const { data: { subscription } } =
      supabaseClient.auth.onAuthStateChange(
        (_evento, siguiente) => {
          if (!activo) return;
          setSession(siguiente);
          setCargando(false);
        }
      );

    supabaseClient.auth.getSession()
      .then(({ data, error: e }) => {
        if (!activo) return;
        if (e) setError(e.message);
        setSession(data?.session ?? null);
        setCargando(false);
      })
      .catch(() => {
        if (!activo) return;
        setError("No se pudo recuperar la sesion de Supabase.");
        setCargando(false);
      });

    return () => {
      activo = false;
      subscription.unsubscribe();
    };
  }, []);

  async function iniciarSesion(e) {
    e.preventDefault();
    setError("");
    setEnviando(true);

    try {
      const { data, error: eAuth } =
        await supabaseClient.auth.signInWithPassword({
          email: email.trim(),
          password,
        });

      if (eAuth) throw eAuth;

      if (!data.user?.email || data.user.is_anonymous === true) {
        throw new Error(
          "Debes usar una cuenta permanente de Supabase Auth."
        );
      }

      setSession(data.session);
      setPassword("");
    } catch (e) {
      setError(e?.message || "No se pudo iniciar sesion.");
    } finally {
      setEnviando(false);
    }
  }

  async function cerrarSesion() {
    setError("");

    const { error: e } = await supabaseClient.auth.signOut();

    if (e) setError(e.message);
    else setSession(null);
  }

  const autorizado = Boolean(
    session?.user?.email &&
    session.user.is_anonymous !== true
  );

  if (cargando) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#050806] text-[#9fbaa7]">
        Comprobando sesion...
      </div>
    );
  }

  if (!autorizado) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#050806] p-4 text-[#e2f1e7]">
        <div className="w-full max-w-md rounded-2xl border border-emerald-900 bg-[#0a1510] p-7 shadow-2xl">
          <p className="text-xs font-bold uppercase tracking-[0.25em] text-[#39ff14]">
            BIOMED / RASPBERRY PI
          </p>

          <h1 className="mt-2 text-2xl font-bold">
            Iniciar sesion
          </h1>

          <p className="mt-2 text-sm text-[#92b49d]">
            Tu sesion quedara guardada para que no tengas
            que escribir tu correo y contrasena cada vez.
          </p>

          <form onSubmit={iniciarSesion} className="mt-6 space-y-4">
            <label className="block text-sm">
              Correo electronico
              <input
                type="email"
                required
                autoComplete="username"
                value={email}
                onChange={e => setEmail(e.target.value)}
                disabled={enviando}
                className="tech-input mt-2 w-full rounded-lg px-3 py-3 text-sm"
                placeholder="admin@ejemplo.com"
              />
            </label>

            <label className="block text-sm">
              Contrasena
              <div className="mt-2 flex overflow-hidden rounded-lg border border-[#244531] bg-[#07120d] focus-within:border-[#39ff14]">
                <input
                  type={verPassword ? "text" : "password"}
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  disabled={enviando}
                  className="min-w-0 flex-1 bg-transparent px-3 py-3 text-sm outline-none"
                />
                <button
                  type="button"
                  onClick={() => setVerPassword(v => !v)}
                  className="px-3 text-xs text-[#a7c5af]"
                >
                  {verPassword ? "Ocultar" : "Ver"}
                </button>
              </div>
            </label>

            {error && (
              <p
                role="alert"
                className="rounded-lg border border-red-700 bg-red-950/30 p-3 text-sm text-red-300"
              >
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={enviando}
              className="w-full rounded-lg bg-[#39ff14] px-4 py-3 font-bold text-[#07120d] disabled:opacity-50"
            >
              {enviando ? "Ingresando..." : "Entrar a BIOMED"}
            </button>
          </form>

          <p className="mt-5 text-xs text-[#799886]">
            La contrasena no se guarda en el codigo.
            Supabase conserva la sesion de forma automatica.
          </p>
        </div>
      </main>
    );
  }

  return (
    <>
      <div className="border-b border-emerald-900 bg-[#09130d] px-4 py-2 text-[#b6d6bf]">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-end gap-3 text-xs">
          <span>
            Cuenta:{" "}
            <strong className="text-[#e2f1e7]">
              {session.user.email}
            </strong>
          </span>

          <button
            onClick={cerrarSesion}
            className="rounded-lg border border-[#315b3b] px-3 py-1.5 hover:border-[#39ff14]"
          >
            Cerrar sesion
          </button>

          {error && (
            <span role="alert" className="text-red-300">
              {error}
            </span>
          )}
        </div>
      </div>

      <App />
    </>
  );
}

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <AccesoBiomedico />
  </StrictMode>
);
