"use client";

import { useState } from "react";
import { Loader2, LockKeyhole, Mail, ShieldCheck } from "lucide-react";
import { getSupabaseAuthBrowserClient } from "@/lib/utils/supabase-auth-browser";

function friendlyAuthError(error) {
  const message = String(error?.message || "");
  if (/invalid login credentials/i.test(message)) return "Email atau kata sandi salah.";
  if (/email not confirmed/i.test(message)) {
    return "Email belum dikonfirmasi. Buka tautan konfirmasi di inbox kamu terlebih dahulu.";
  }
  if (/user already registered|already been registered/i.test(message)) {
    return "Email sudah terdaftar. Silakan masuk.";
  }
  if (/password should be at least/i.test(message)) return "Kata sandi minimal 6 karakter.";
  if (/rate limit|too many/i.test(message)) return "Terlalu banyak percobaan. Coba lagi sebentar lagi.";
  if (/invalid.*email|unable to validate email/i.test(message)) return "Format email tidak valid.";
  if (/signups not allowed|signup.*disabled/i.test(message)) return "Pendaftaran akun sedang dinonaktifkan.";
  return "Autentikasi gagal. Periksa koneksi lalu coba lagi.";
}

export default function ReceiptAuthGate({ notice = "" }) {
  const [mode, setMode] = useState("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");

  const supabase = getSupabaseAuthBrowserClient();

  if (!supabase) {
    return (
      <div className="receipt-auth receipt-auth--unconfigured">
        <span className="receipt-auth__icon">
          <ShieldCheck aria-hidden="true" />
        </span>
        <h3>Login belum tersedia</h3>
        <p>
          Scanner struk membutuhkan Supabase Auth. Konfigurasikan variabel lingkungan Supabase di
          server terlebih dahulu.
        </p>
      </div>
    );
  }

  const switchMode = (nextMode) => {
    setMode(nextMode);
    setError("");
    setInfo("");
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    setInfo("");
    const cleanEmail = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError("Format email tidak valid.");
      return;
    }
    if (password.length < 6) {
      setError("Kata sandi minimal 6 karakter.");
      return;
    }

    setBusy(true);
    try {
      if (mode === "login") {
        const { error: signInError } = await supabase.auth.signInWithPassword({
          email: cleanEmail,
          password,
        });
        if (signInError) {
          setError(friendlyAuthError(signInError));
          return;
        }
        setPassword("");
      } else {
        const { data, error: signUpError } = await supabase.auth.signUp({
          email: cleanEmail,
          password,
        });
        if (signUpError) {
          setError(friendlyAuthError(signUpError));
          return;
        }
        if (!data?.session) {
          setInfo(
            "Akun dibuat. Cek email kamu untuk konfirmasi, lalu masuk dengan email dan kata sandi yang sama."
          );
          setMode("login");
          setPassword("");
        }
      }
    } catch {
      setError("Tidak dapat terhubung ke layanan autentikasi. Coba lagi.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="receipt-auth">
      <span className="receipt-auth__icon">
        <ShieldCheck aria-hidden="true" />
      </span>
      <h3>{mode === "login" ? "Masuk untuk memindai struk" : "Buat akun EDUCRAZY"}</h3>
      <p>
        Struk dan gambar struk disimpan privat di akunmu. Masuk diperlukan agar data hanya bisa
        diakses olehmu.
      </p>

      {notice ? (
        <p className="receipt-form__notice" role="status">
          {notice}
        </p>
      ) : null}

      <form className="receipt-auth__form" onSubmit={handleSubmit} noValidate>
        <div className={`field${error && /email/i.test(error) ? " field--invalid" : ""}`}>
          <label className="field__label" htmlFor="receipt-auth-email">
            Email
          </label>
          <div className="field__control">
            <Mail aria-hidden="true" className="receipt-input-icon" />
            <input
              id="receipt-auth-email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="nama@email.com"
              disabled={busy}
            />
          </div>
        </div>

        <div className={`field${error && /sandi/i.test(error) ? " field--invalid" : ""}`}>
          <label className="field__label" htmlFor="receipt-auth-password">
            Kata sandi
          </label>
          <div className="field__control">
            <LockKeyhole aria-hidden="true" className="receipt-input-icon" />
            <input
              id="receipt-auth-password"
              type="password"
              autoComplete={mode === "login" ? "current-password" : "new-password"}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="Minimal 6 karakter"
              disabled={busy}
            />
          </div>
        </div>

        {error ? (
          <p className="receipt-form__error" role="alert">
            {error}
          </p>
        ) : null}
        {info ? (
          <p className="receipt-form__info" role="status">
            {info}
          </p>
        ) : null}

        <button type="submit" className="btn btn--primary btn--block" disabled={busy}>
          {busy ? <Loader2 className="receipt-spin" aria-hidden="true" /> : null}
          {busy ? "Memproses..." : mode === "login" ? "Masuk" : "Daftar akun"}
        </button>
      </form>

      <p className="receipt-auth__switch">
        {mode === "login" ? "Belum punya akun?" : "Sudah punya akun?"}{" "}
        <button
          type="button"
          className="text-link"
          onClick={() => switchMode(mode === "login" ? "signup" : "login")}
          disabled={busy}
        >
          {mode === "login" ? "Daftar" : "Masuk"}
        </button>
      </p>
    </div>
  );
}
