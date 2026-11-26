import { Bell, BellRing, CheckCircle2, Send, Loader2, AlertCircle } from "lucide-react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { z } from "zod";
import { registerToWaitlist } from "@/stores/useWaitlistStore";
import { TurnstileField } from "@/components/site";

const emailSchema = z.string().trim().email("Adresse email invalide");

interface NotifyFormProps {
  /** Libellé affiché à l'utilisateur, ex: "SPC Meet" */
  platformName: string;
}

export function NotifyForm({ platformName }: NotifyFormProps) {
  const [email, setEmail] = useState("");
  const [registered, setRegistered] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [turnstileToken, setTurnstileToken] = useState<string | null>(null);
  const [turnstileResetSignal, setTurnstileResetSignal] = useState(0);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);

    const parsed = emailSchema.safeParse(email);
    if (!parsed.success) {
      toast.error("Adresse email invalide", {
        description: "Vérifiez le format de votre adresse, ex : prenom@exemple.com",
      });
      return;
    }
    if (!turnstileToken) {
      setError("Veuillez valider la vérification anti-robot.");
      return;
    }

    setIsSubmitting(true);
    try {
      const { registration, message } = await registerToWaitlist({ email: parsed.data, turnstileToken });
      setRegistered(registration.email);
      toast.success("Vous êtes sur la liste !", {
        description: message ?? `Nous préviendrons ${registration.email} dès le lancement de ${platformName}.`,
        icon: <BellRing className="size-4" />,
      });
      setEmail("");
    } catch (err) {
      const message = err instanceof Error ? err.message : "Une erreur inattendue est survenue.";
      setError(message);
      toast.error("Inscription impossible", { description: message });
    } finally {
      setIsSubmitting(false);
      setTurnstileToken(null);
      setTurnstileResetSignal((current) => current + 1);
    }
  };

  const handleReset = () => {
    setRegistered(null);
  };

  if (registered) {
    return (
      <div className="glass-card mx-auto flex w-full max-w-xl flex-col items-center gap-3 rounded-2xl px-6 py-5 text-center">
        <CheckCircle2 className="size-6 text-brand" />
        <p className="text-sm font-semibold text-foreground">
          Notification activée pour{" "}
          <span className="font-mono text-[13px] text-brand">{registered}</span>
        </p>
        <p className="text-xs text-muted-foreground">
          Vous serez averti en priorité dès l'ouverture de {platformName}.
        </p>
        <button
          onClick={handleReset}
          className="cursor-pointer text-xs font-medium text-muted-foreground underline-offset-4 transition-colors hover:text-brand hover:underline"
        >
          Utiliser une autre adresse
        </button>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-xl">
      <form
        onSubmit={handleSubmit}
        className="glass-card flex w-full flex-col gap-3 rounded-2xl p-2.5 sm:flex-row sm:flex-wrap sm:items-center"
      >
        <label htmlFor="notify-email" className="sr-only">
          Adresse email
        </label>
        <div className="flex flex-1 items-center gap-2 px-3 sm:order-1">
          <Bell className="size-4 shrink-0 text-muted-foreground" />
          <input
            id="notify-email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Entrez votre adresse email"
            className="w-full bg-transparent py-2.5 text-sm text-foreground outline-none placeholder:text-muted-foreground"
            autoComplete="email"
            disabled={isSubmitting}
          />
        </div>
        <div className="w-full sm:order-2 sm:basis-full">
          <TurnstileField
            action="waitlist"
            onTokenChange={setTurnstileToken}
            resetSignal={turnstileResetSignal}
          />
        </div>
        <button
          type="submit"
          disabled={isSubmitting || !turnstileToken}
          className="gradient-brand glow-brand flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl px-6 py-3 text-sm font-semibold text-primary-foreground transition-transform duration-200 hover:scale-[1.02] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:scale-100 sm:order-3"
        >
          {isSubmitting ? (
            <>
              <Loader2 className="size-4 animate-spin" /> Envoi…
            </>
          ) : (
            <>
              M'avertir du lancement
              <Send className="size-4" />
            </>
          )}
        </button>
      </form>

      {error && (
        <p className="mt-2 flex items-center gap-1.5 text-xs text-destructive">
          <AlertCircle className="size-3.5 shrink-0" /> {error}
        </p>
      )}
    </div>
  );
}
