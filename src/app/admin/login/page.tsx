"use client";

import { useMutation } from "@tanstack/react-query";
import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { sanitizeRedirectPath } from "@/lib/security";
import { loginSchema } from "@/lib/validation";

function LoginFormInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const safeNext = sanitizeRedirectPath(searchParams.get("next"), "/admin");

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPwd, setShowPwd] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loginMutation = useMutation({
    mutationFn: async (creds: { username: string; password: string }) => {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(creds),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error || "Sign in failed");
      }
      return json;
    },
    onSuccess: () => {
      router.replace(safeNext);
      router.refresh();
    },
    onError: (err: Error) => {
      setErrorMsg(err.message);
    },
  });

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    const parsed = loginSchema.safeParse({ username, password });
    if (!parsed.success) {
      setErrorMsg(parsed.error.issues[0]?.message || "Enter valid credentials.");
      return;
    }
    loginMutation.mutate(parsed.data);
  }

  return (
    <div
      style={{
        minHeight: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "1.5rem",
        background: "linear-gradient(135deg, #081B33 0%, #0F294A 65%, #1A3E6D 100%)",
      }}
    >
      <div className="form-box" style={{ maxWidth: "430px", width: "100%" }}>
        <div style={{ textAlign: "center", marginBottom: "1.75rem" }}>
          <Image
            src="/images/logo-official.png"
            alt="Nilkanth Architects"
            width={150}
            height={54}
            style={{ height: "54px", width: "auto", margin: "0 auto 0.85rem" }}
          />
          <h1 style={{ fontSize: "1.45rem", color: "var(--color-blue)", marginBottom: "0.3rem" }}>
            Nilkanth Studio Portal
          </h1>
          <p style={{ fontSize: "0.88rem", color: "var(--text-muted)", margin: 0 }}>
            Authorized personnel sign-in
          </p>
        </div>

        {errorMsg ? <div className="form-message error">{errorMsg}</div> : null}

        <form onSubmit={onSubmit} noValidate>
          <div className="form-group">
            <label className="form-label" htmlFor="admin-user">Username</label>
            <input
              id="admin-user"
              type="text"
              autoComplete="username"
              className="form-control"
              required
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Enter username"
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="admin-pass">Password</label>
            <div style={{ position: "relative" }}>
              <input
                id="admin-pass"
                type={showPwd ? "text" : "password"}
                autoComplete="current-password"
                className="form-control"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password"
                style={{ paddingRight: "4.25rem" }}
              />
              <button
                type="button"
                onClick={() => setShowPwd((v) => !v)}
                style={{
                  position: "absolute",
                  right: "0.75rem",
                  top: "50%",
                  transform: "translateY(-50%)",
                  background: "transparent",
                  border: "none",
                  color: "var(--color-blue)",
                  fontWeight: 700,
                  fontSize: "0.78rem",
                  cursor: "pointer",
                }}
              >
                {showPwd ? "Hide" : "Show"}
              </button>
            </div>
          </div>

          <button
            type="submit"
            className="btn btn-blue"
            style={{ width: "100%", color: "#fff" }}
            disabled={loginMutation.isPending}
          >
            {loginMutation.isPending ? "Verifying Session..." : "Sign In Securely →"}
          </button>
        </form>

        <div style={{ textAlign: "center", marginTop: "1.25rem" }}>
          <Link prefetch={false} href="/" style={{ fontSize: "0.84rem", color: "var(--text-muted)", fontWeight: 600 }}>
            ← Return to Public Website
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function AdminLoginPage() {
  return (
    <Suspense fallback={<div style={{ minHeight: "100vh", background: "#081B33" }} />}>
      <LoginFormInner />
    </Suspense>
  );
}
