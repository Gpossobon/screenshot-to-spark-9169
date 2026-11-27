import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Loader2, Lock, Mail } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { AuthField } from "@/components/auth/AuthField";
import { AuthLayout } from "@/components/auth/AuthLayout";
import { FormAlert } from "@/components/auth/FormAlert";
import { Button } from "@/components/ui/button";
import { useAuthSession } from "@/hooks/use-auth-session";
import { sendEmailVerification, signInWithEmailAndPassword, signOut } from "firebase/auth";
import { fbAuth } from "@/integrations/firebase/client";
import { translateAuthError, validateEmail } from "@/lib/auth-validation";
import { apiLogin } from "@/lib/api-client";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Entrar | MouseTrap Car Race" },
      {
        name: "description",
        content:
          "Acesse sua conta na plataforma MouseTrap Car Race e prepare-se para a próxima corrida de carrinhos movidos a ratoeira.",
      },
      { property: "og:title", content: "Entrar | MouseTrap Car Race" },
      {
        property: "og:description",
        content: "Acesse sua conta e prepare-se para a próxima corrida.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: LoginPage,
});

function LoginPage() {
  const navigate = useNavigate();
  const { session } = useAuthSession();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [touched, setTouched] = useState({ email: false, password: false });
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState("");

  useEffect(() => {
    if (session) navigate({ to: "/minha-equipe", replace: true });
  }, [session, navigate]);

  const emailError = touched.email ? validateEmail(email) : null;
  const passwordError = touched.password && !password ? "Informe sua senha." : null;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setTouched({ email: true, password: true });
    if (validateEmail(email) || !password || submitting) return;
    setSubmitting(true);
    setFormError("");
    try {
      await apiLogin(email.trim(), password);
    } catch (error) {
      setSubmitting(false);
      const msg = error instanceof Error ? error.message : "";
      setFormError(
        ["api-login-400", "api-login-401", "api-login-403"].includes(msg)
          ? "E-mail ou senha incorretos."
          : "Não foi possível entrar agora. Tente novamente.",
      );
      return;
    }
    try {
      const auth = fbAuth();
      const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
      if (!cred.user.emailVerified) {
        await sendEmailVerification(cred.user).catch(() => {});
        await signOut(auth);
        setSubmitting(false);
        setFormError("Confirme seu e-mail pelo link enviado antes de entrar. Reenviamos o link.");
        return;
      }
    } catch (error) {
      setSubmitting(false);
      setFormError(translateAuthError(error));
      return;
    }
    setSubmitting(false);
    navigate({ to: "/minha-equipe", replace: true });
  }

  return (
    <AuthLayout
      mode="signin"
      title="Acesse sua conta"
      subtitle="Entre na plataforma e prepare-se para a próxima corrida."
    >
      <form noValidate onSubmit={handleSubmit} className="space-y-4 short:space-y-3">
        {formError && <FormAlert tone="error">{formError}</FormAlert>}

        <AuthField
          label="E-mail"
          icon={Mail}
          type="email"
          name="email"
          autoComplete="email"
          inputMode="email"
          placeholder="Digite seu endereço de e-mail"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          onBlur={() => setTouched((t) => ({ ...t, email: true }))}
          error={emailError}
        />

        <div className="space-y-2">
          <AuthField
            label="Senha"
            icon={Lock}
            name="password"
            autoComplete="current-password"
            placeholder="Digite sua senha"
            required
            revealable
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            onBlur={() => setTouched((t) => ({ ...t, password: true }))}
            error={passwordError}
          />
          <Link
            to="/recuperar-senha"
            className="inline-block rounded text-sm font-semibold text-muted-foreground underline underline-offset-4 transition-colors hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            Esqueceu sua senha?
          </Link>
        </div>

        <Button type="submit" variant="race" size="auth" disabled={submitting} aria-busy={submitting}>
          {submitting && <Loader2 className="animate-spin" aria-hidden="true" />}
          {submitting ? "Entrando..." : "Entrar"}
        </Button>
      </form>


      <div className="mt-6 border-t border-border pt-4 short:mt-4 short:pt-3 text-[15px] font-semibold text-foreground">
        Ainda não tem uma conta?{" "}
        <Link
          to="/cadastro"
          className="rounded text-primary underline underline-offset-4 hover:text-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          Criar conta
        </Link>
      </div>
    </AuthLayout>
  );
}
