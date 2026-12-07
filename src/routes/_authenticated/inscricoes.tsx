import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useSuspenseQuery, useQueryClient } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { Loader2, Plus, Eye, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { TeamHeader } from "@/components/team/TeamHeader";
import { InstitutionalFooter } from "@/components/auth/InstitutionalFooter";
import { ApiPageError } from "@/components/portal/ApiPageError";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { FormAlert } from "@/components/auth/FormAlert";
import { catalogQuery, recordQuery, createRegistration } from "@/lib/api-endpoints";
import { isTeamCaptain } from "@/lib/api-permissions";
import { field } from "@/lib/mt-api";
import { portalHead } from "@/lib/portal-head";
export const Route = createFileRoute("/_authenticated/inscricoes")({
  head: () =>
    portalHead("InscriÃ§Ãµes", "InscriÃ§Ãµes das equipes nos eventos da MouseTrap Car Race."),
  loader: async ({ context }) => {
    await Promise.all(
      ["equipes", "eventos", "inscricoes"].map((c) =>
        context.queryClient.ensureQueryData(
          catalogQuery(c as "equipes" | "eventos" | "inscricoes"),
        ),
      ),
    );
  },
  errorComponent: ApiPageError,
  component: RegistrationsPage,
});
function RegistrationsPage() {
  const { user } = Route.useRouteContext();
  const client = useQueryClient();
  const { data: teams } = useSuspenseQuery(catalogQuery("equipes"));
  const { data: events } = useSuspenseQuery(catalogQuery("eventos"));
  const { data: rows } = useSuspenseQuery(catalogQuery("inscricoes"));
  const own = teams.filter((t) => isTeamCaptain(t, user.id));
  const [team, setTeam] = useState("");
  const [event, setEvent] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [detailId, setDetailId] = useState("");
  const detail = useQuery({ ...recordQuery("inscricoes", detailId), enabled: !!detailId });
  const name = (id: string) => field(teams.find((t) => field(t, "id") === id) ?? {}, "nome") || id;
  const eventName = (id: string) =>
    field(events.find((e) => field(e, "id") === id) ?? {}, "nome", "edicao") || id;
  async function refresh() {
    await Promise.all([
      client.invalidateQueries({ queryKey: ["firestore-catalog", "inscricoes"] }),
      client.invalidateQueries({ queryKey: ["firestore-catalog", "eventos"] }),
    ]);
  }
  async function submit(e: FormEvent) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      await createRegistration(event, team);
      await refresh();
      toast.success("Equipe inscrita no evento.");
      setEvent("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "NÃ£o foi possÃ­vel realizar a inscriÃ§Ã£o.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="flex min-h-viewport flex-col bg-background">
      <TeamHeader />
      <main className="mx-auto w-full max-w-4xl flex-1 px-5 py-10">
        <div className="flex items-center justify-between gap-3">
          <h1 className="font-headline text-3xl">InscriÃ§Ãµes</h1>
          <Button
            variant="outline"
            size="icon"
            aria-label="Atualizar inscriÃ§Ãµes"
            title="Atualizar inscriÃ§Ãµes"
            onClick={refresh}
          >
            <RefreshCw />
          </Button>
        </div>
        {own.length > 0 ? (
          <section className="mt-8 border-y border-border py-6">
            <h2 className="font-display text-xl font-bold">Inscrever minha equipe</h2>
            <form onSubmit={submit} className="mt-4 space-y-4">
              {error && <FormAlert tone="error">{error}</FormAlert>}
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <label id="registration-team-label" className="text-sm font-semibold">
                    Equipe
                  </label>
                  <Select value={team} onValueChange={setTeam}>
                    <SelectTrigger aria-labelledby="registration-team-label" className="w-full">
                      <SelectValue placeholder="Selecione sua equipe" />
                    </SelectTrigger>
                    <SelectContent>
                      {own.map((t) => (
                        <SelectItem key={field(t, "id")} value={field(t, "id")}>
                          {field(t, "nome")}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <label id="registration-event-label" className="text-sm font-semibold">
                    Evento
                  </label>
                  <Select value={event} onValueChange={setEvent}>
                    <SelectTrigger aria-labelledby="registration-event-label" className="w-full">
                      <SelectValue placeholder="Selecione o evento" />
                    </SelectTrigger>
                    <SelectContent>
                      {events.map((e) => (
                        <SelectItem key={field(e, "id")} value={field(e, "id")}>
                          {field(e, "nome", "edicao")}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <Button type="submit" disabled={busy || !team || !event}>
                {busy ? <Loader2 className="animate-spin" /> : <Plus />}Inscrever equipe
              </Button>
            </form>
          </section>
        ) : (
          <p className="mt-6 text-muted-foreground">
            A inscriÃ§Ã£o deve ser feita pelo capitÃ£o da equipe. Acesso de administrador depende
            das permissões configuradas no Firestore.
          </p>
        )}
        <section className="mt-8">
          <h2 className="font-display text-xl font-bold">Equipes inscritas</h2>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-border text-sm text-muted-foreground">
                  <th className="py-3">Equipe</th>
                  <th className="py-3">Evento</th>
                  <th className="py-3 text-right">Detalhes</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={field(r, "id")} className="border-b border-border">
                    <td className="py-3 pr-4">{name(field(r, "team_id"))}</td>
                    <td className="py-3 pr-4">{eventName(field(r, "event_id"))}</td>
                    <td className="py-3 text-right">
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label={`Ver inscriÃ§Ã£o de ${name(field(r, "team_id"))}`}
                        title="Ver inscriÃ§Ã£o"
                        onClick={() => setDetailId(field(r, "id"))}
                      >
                        <Eye />
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!rows.length && (
              <p className="py-6 text-muted-foreground">Nenhuma inscriÃ§Ã£o encontrada.</p>
            )}
          </div>
        </section>
        <Link to="/minha-equipe" className="mt-6 inline-block text-primary underline">
          Minha equipe
        </Link>
      </main>
      <InstitutionalFooter />
      <Dialog
        open={!!detailId}
        onOpenChange={(o) => {
          if (!o) setDetailId("");
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Detalhes da inscriÃ§Ã£o</DialogTitle>
            <DialogDescription>
              ConfirmaÃ§Ã£o de presenÃ§a indisponÃ­vel: o cadastro ainda não tem esse campo.
            </DialogDescription>
          </DialogHeader>
          {detail.isPending ? (
            <p>Carregandoâ€¦</p>
          ) : detail.error ? (
            <FormAlert tone="error">{detail.error.message}</FormAlert>
          ) : (
            <dl className="space-y-4">
              <div>
                <dt className="text-sm text-muted-foreground">Equipe</dt>
                <dd>{name(field(detail.data ?? {}, "team_id"))}</dd>
              </div>
              <div>
                <dt className="text-sm text-muted-foreground">Evento</dt>
                <dd>{eventName(field(detail.data ?? {}, "event_id"))}</dd>
              </div>
              <div>
                <dt className="text-sm text-muted-foreground">Identificador</dt>
                <dd className="break-all">{detailId}</dd>
              </div>
            </dl>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
