import { createFileRoute } from "@tanstack/react-router";
import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { Lock, Mail, Loader2 } from "lucide-react";
import { AuthLayout } from "@/components/auth/AuthLayout";
import { AuthField } from "@/components/auth/AuthField";
import { FormAlert } from "@/components/auth/FormAlert";
import { Button } from "@/components/ui/button";
import { useAuthSession } from "@/hooks/use-auth-session";
import { sendVerificationEmail } from "@/lib/firebase-auth";
import { translateAuthError } from "@/lib/auth-validation";
import { portalHead } from "@/lib/portal-head";

const RESEND_COOLDOWN_SECONDS = 60;
const EMAIL_VERIFICATION_CHANNEL = "mousetrap-email-verification";

export const Route = createFileRoute("/verificar-email")({
  validateSearch: (search: Record<string, unknown>) => ({
    mode: typeof search["mode"] === "string" ? search["mode"] : "",
  }),
  head: () => portalHead("Confirmar e-mail", "Confirme o e-mail da sua conta MouseTrap Car Race."),
  component: VerifyEmail,
});

function VerifyEmail() {
  const { mode } = Route.useSearch();
  const { session, error: sessionError } = useAuthSession();
  const verificationSucceeded = mode === "verified";
  const channelRef = useRef<BroadcastChannel | null>(null);
  const sessionUidRef = useRef<string | null>(null);
  const pendingVerifiedUidRef = useRef<string | null>(null);
  const verificationCountdownStartedRef = useRef(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [password, setPassword] = useState("");
  const [resendCooldown, setResendCooldown] = useState(0);
  const [verificationCountdown, setVerificationCountdown] = useState<number | null>(null);

  const startCountdown = useCallback((uid: string) => {
    if (
      verificationCountdownStartedRef.current ||
      sessionUidRef.current !== uid ||
      document.visibilityState !== "visible"
    ) {
      return;
    }

    verificationCountdownStartedRef.current = true;
    pendingVerifiedUidRef.current = null;
    setVerificationCountdown(5);
  }, []);

  useEffect(() => {
    const tryStartCountdown = () => {
      const uid = pendingVerifiedUidRef.current;
      if (uid) startCountdown(uid);
    };

    document.addEventListener("visibilitychange", tryStartCountdown);
    window.addEventListener("focus", tryStartCountdown);
    return () => {
      document.removeEventListener("visibilitychange", tryStartCountdown);
      window.removeEventListener("focus", tryStartCountdown);
    };
  }, [startCountdown]);

  useEffect(() => {
    sessionUidRef.current = session?.user.id ?? null;
    if (
      !verificationSucceeded &&
      pendingVerifiedUidRef.current === sessionUidRef.current &&
      sessionUidRef.current
    ) {
      startCountdown(sessionUidRef.current);
    }
  }, [session?.user.id, startCountdown, verificationSucceeded]);

  useEffect(() => {
    if (typeof BroadcastChannel === "undefined") return;

    const channel = new BroadcastChannel(EMAIL_VERIFICATION_CHANNEL);
    channelRef.current = channel;
    channel.onmessage = (event: MessageEvent<{ type?: unknown; uid?: unknown }>) => {
      if (
        verificationSucceeded ||
        event.data?.type !== "verified" ||
        typeof event.data.uid !== "string"
      ) {
        return;
      }
      pendingVerifiedUidRef.current = event.data.uid;
      if (sessionUidRef.current === event.data.uid) {
        startCountdown(event.data.uid);
      }
    };

    return () => {
      channel.close();
      channelRef.current = null;
    };
  }, [startCountdown, verificationSucceeded]);

  useEffect(() => {
    if (verificationCountdown === null) return;
    const timeout = window.setTimeout(() => {
      if (verificationCountdown === 1) {
        const url = new URL("/evento", window.location.origin);
        window.location.replace(url.href);
        return;
      }
      setVerificationCountdown((remaining) => (remaining === null ? null : remaining - 1));
    }, 1000);
    return () => window.clearTimeout(timeout);
  }, [verificationCountdown]);

  useEffect(() => {
    const uid = session?.user.id;
    if (!verificationSucceeded || !session?.user.emailVerified || !uid) return;
    channelRef.current?.postMessage({ type: "verified", uid });
  }, [session?.user.emailVerified, session?.user.id, verificationSucceeded]);

  useEffect(() => {
    if (resendCooldown === 0) return;
    const timeout = window.setTimeout(
      () => setResendCooldown((remaining) => Math.max(remaining - 1, 0)),
      1000,
    );
    return () => window.clearTimeout(timeout);
  }, [resendCooldown]);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!session || !password || busy) return;
    setBusy(true);
    setError("");
    setMessage("");
    try {
      await sendVerificationEmail(session.user.email, password);
      setMessage("Solicitação enviada. Confira seu e-mail.");
      setPassword("");
      setResendCooldown(RESEND_COOLDOWN_SECONDS);
    } catch (e) {
      setError(translateAuthError(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthLayout mode="none" title="Confirme seu e-mail" subtitle="MouseTrap Car Race">
      {verificationSucceeded && (
        <FormAlert tone="success">
          E-mail confirmado com sucesso. Feche esta aba e volte à aba principal.
        </FormAlert>
      )}
      {verificationCountdown !== null && (
        <FormAlert tone="success">
          Confirmação recebida. Voltando para a página inicial do evento em {verificationCountdown}
          ...
        </FormAlert>
      )}
      {!verificationSucceeded && verificationCountdown === null && (
        <form onSubmit={submit} className="space-y-4">
          {sessionError && <FormAlert tone="error">{translateAuthError(sessionError)}</FormAlert>}
          {error && <FormAlert tone="error">{error}</FormAlert>}
          {message && <FormAlert tone="success">{message}</FormAlert>}
          {resendCooldown > 0 && (
            <p className="text-sm text-muted-foreground">
              Você poderá solicitar outro link em{" "}
              <span className="font-semibold tabular-nums">{formatCountdown(resendCooldown)}</span>.
            </p>
          )}
          {session ? (
            <>
              <p className="flex items-center gap-2 text-sm text-muted-foreground">
                <Mail aria-hidden="true" className="size-4" /> {session.user.email}
              </p>
              <AuthField
                label="Senha"
                icon={Lock}
                name="password"
                type="password"
                autoComplete="current-password"
                placeholder="Digite sua senha para confirmar"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </>
          ) : !sessionError ? (
            <FormAlert tone="error">
              Entre na sua conta para solicitar a confirmação do e-mail.
            </FormAlert>
          ) : null}
          <Button
            type="submit"
            size="auth"
            disabled={busy || resendCooldown > 0 || !session || !password}
          >
            {busy && <Loader2 className="animate-spin" aria-hidden="true" />}
            Reenviar confirmação
          </Button>
        </form>
      )}
    </AuthLayout>
  );
}

function formatCountdown(totalSeconds: number) {
  const minutes = Math.floor(totalSeconds / 60)
    .toString()
    .padStart(2, "0");
  const seconds = (totalSeconds % 60).toString().padStart(2, "0");
  return `${minutes}:${seconds}`;
}
