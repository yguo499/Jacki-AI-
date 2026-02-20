"use client";

import { FormEvent, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import "./AuthClient.css";

type AuthMode = "login" | "signup";

type AuthResponse = {
  message?: string;
  user?: {
    id?: string;
    email?: string;
  };
  session?: {
    access_token?: string;
    refresh_token?: string;
  };
  error?: string;
};

async function callAuthApi(mode: AuthMode, email: string, password: string) {
  const endpoint = mode === "login" ? "/API/auth/login" : "/API/auth/signup";

  const response = await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });

  const payload = (await response.json().catch(() => ({}))) as AuthResponse;

  if (!response.ok) {
    throw new Error(payload.error ?? "Authentication failed");
  }

  return payload;
}

export default function AuthClient() {
  const router = useRouter();
  const [mode, setMode] = useState<AuthMode>("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const heading = useMemo(
    () => (mode === "login" ? "Welcome Back" : "Create Account"),
    [mode],
  );

  const subtitle = useMemo(
    () =>
      mode === "login"
        ? "Sign in to continue to your editor workspace."
        : "Create your account to start writing.",
    [mode],
  );

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setLoading(true);
    setError("");
    setMessage("");

    try {
      const payload = await callAuthApi(mode, email.trim(), password);

      if (mode === "signup") {
        setMessage(
          payload.message ??
            "Signup successful. Check your email for confirmation if enabled.",
        );
        setMode("login");
        return;
      }

      setMessage("Login successful. Redirecting to editor...");
      router.push("/Editor");
      router.refresh();
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Authentication failed";
      setError(msg);
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="auth-root">
      <section className="auth-card">
        <header className="auth-header">
          <h1>{heading}</h1>
          <p>{subtitle}</p>
        </header>

        <form className="auth-form" onSubmit={onSubmit}>
          <label htmlFor="auth-email">Email</label>
          <input
            id="auth-email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@domain.com"
          />

          <label htmlFor="auth-password">Password</label>
          <input
            id="auth-password"
            type="password"
            autoComplete={mode === "login" ? "current-password" : "new-password"}
            required
            minLength={6}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="At least 6 characters"
          />

          <button type="submit" disabled={loading}>
            {loading ? "Please wait..." : mode === "login" ? "Sign In" : "Sign Up"}
          </button>
        </form>

        {error ? <p className="auth-error">{error}</p> : null}
        {message ? <p className="auth-message">{message}</p> : null}

        <footer className="auth-footer">
          {mode === "login" ? (
            <button type="button" onClick={() => setMode("signup")}>
              Need an account? Create one
            </button>
          ) : (
            <button type="button" onClick={() => setMode("login")}>
              Already have an account? Sign in
            </button>
          )}
        </footer>
      </section>
    </main>
  );
}
