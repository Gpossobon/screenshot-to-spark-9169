import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Eye, Pencil, Plus, RefreshCw, CheckCircle2, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { field, type Raw } from "@/lib/mt-api";
import {
  catalogs,
  catalogQuery,
  recordQuery,
  membersQuery,
  startsByRoundQuery,
  startsByTeamQuery,
  createRecord,
  updateRecord,
  deleteRecord,
  addMember,
  replaceMember,
  type Catalog,
} from "@/lib/api-endpoints";
import { catalogLabels, recordFields, fieldLabels } from "@/lib/api-catalog-config";
import { isTeamCaptain } from "@/lib/api-permissions";
import { isAdminQueryOptions } from "@/lib/captain-requests";
import { listFirestoreRows } from "@/lib/firestore-data";
import { portalHead } from "@/lib/portal-head";
import { TeamHeader } from "@/components/team/TeamHeader";
import { InstitutionalFooter } from "@/components/auth/InstitutionalFooter";
import { ApiPageError, ApiNotFound } from "@/components/portal/ApiPageError";
import { RecordForm } from "@/components/portal/RecordForm";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
const pickCatalog = (s: string | undefined): Catalog => catalogs.find((c) => c === s) ?? "eventos";

function editableInitial(catalog: Catalog, row: Raw | undefined): Raw {
  if (!row) return {};
  if (catalog === "largadas") return { ...row, equipe: row["equipe"] ?? row["team_id"] ?? row["teamId"] ?? "" };
  if (catalog !== "eventos") return row;
  return {
    ...row,
    nome: row["nome"] ?? row["name"] ?? "",
    dataFim: row["dataFim"] ?? row["fim"] ?? row["endsAt"] ?? "",
    programacao: row["programacao"] ?? row["cronograma"] ?? row["schedule"] ?? [],
  };
}

export const Route = createFileRoute("/_authenticated/gestao")({
  validateSearch: (
    s: Record<string, unknown>,
  ): { catalog?: string; id?: string; round?: number; team?: string } => ({
    ...(typeof s["catalog"] === "string" ? { catalog: s["catalog"] } : {}),
    ...(typeof s["id"] === "string" ? { id: s["id"] } : {}),
    ...(Number(s["round"]) > 0 ? { round: Math.floor(Number(s["round"])) } : {}),
    ...(typeof s["team"] === "string" ? { team: s["team"] } : {}),
  }),
  loaderDeps: ({ search }) => ({ catalog: pickCatalog(search.catalog) }),
  loader: ({ context, deps }) => context.queryClient.ensureQueryData(catalogQuery(deps.catalog)),
  head: () =>
    portalHead(
      "Dados da competiÃ§Ã£o",
      "Eventos, turmas, professores, inscriÃ§Ãµes, notÃ­cias e largadas da MouseTrap Car Race.",
    ),
  errorComponent: ApiPageError,
  notFoundComponent: ApiNotFound,
  component: CatalogPage,
});
function CatalogPage() {
  const { user } = Route.useRouteContext();
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const client = useQueryClient();
  const catalog = pickCatalog(search.catalog);
  const id = search.id ?? "";
  const { data: records } = useSuspenseQuery(catalogQuery(catalog));
  const teams = useQuery({ ...catalogQuery("equipes"), enabled: catalog === "largadas" });
  const teamRows = teams.data ?? [];
  const teamNameById = new Map<string, string>();
  const teamOptions = teamRows.map((team) => {
    const id = String(team["id"] ?? team["idGoogle"] ?? "");
    const name = String(team["nome"] ?? team["name"] ?? id);
    if (id) teamNameById.set(id, name);
    const slug = team["slug"];
    if (typeof slug === "string" && slug) teamNameById.set(slug, name);
    return { value: id, label: name };
  }).filter((option) => option.value);
  const detail = useQuery({ ...recordQuery(catalog, id), enabled: !!id });
  const members = useQuery({ ...membersQuery(id), enabled: !!id && catalog === "equipes" });
  const byRound = useQuery({
    ...startsByRoundQuery(search.round ?? 1),
    enabled: catalog === "largadas" && !!search.round && !search.team,
  });
  const byTeam = useQuery({
    ...startsByTeamQuery(search.team ?? ""),
    enabled: catalog === "largadas" && !!search.team,
  });
  const filtered = search.team ? byTeam : byRound;
  const { data: isAdmin } = useQuery({ ...isAdminQueryOptions(user.id), enabled: !!user.id });
  const health = useQuery({
    queryKey: ["firestore-health"],
    queryFn: async () => {
      await listFirestoreRows("noticias");
      return true;
    },
    retry: false,
  });
  const canManageTeam =
    catalog === "equipes" && (!!isAdmin || isTeamCaptain(detail.data, user.id));
  const canEdit = !!isAdmin || canManageTeam || (catalog === "alunos" && id === user.id);
  const [editing, setEditing] = useState(false);
  const [creating, setCreating] = useState(false);
  const [adding, setAdding] = useState(false);
  const [replacing, setReplacing] = useState(false);
  const [notice, setNotice] = useState("");
  async function refresh() {
    await Promise.all([
      client.invalidateQueries({ queryKey: ["firestore-catalog"] }),
      client.invalidateQueries({ queryKey: ["firestore-integrantes"] }),
      client.invalidateQueries({ queryKey: ["portal"] }),
      client.invalidateQueries({ queryKey: ["my-team"] }),
      client.invalidateQueries({ queryKey: ["academic-profile"] }),
      client.invalidateQueries({ queryKey: ["firestore-team"] }),
      client.invalidateQueries({ queryKey: ["firestore-largadas"] }),
      client.invalidateQueries({ queryKey: ["my-team-details"] }),
    ]);
  }
  const rows =
    catalog === "largadas" && (search.team || search.round) ? (filtered.data ?? []) : records;
  function show(row: Raw) {
    void navigate({ to: ".", search: (s) => ({ ...s, id: field(row, "id", "idGoogle") }) });
    setNotice("");
  }
  return (
    <div className="flex min-h-viewport flex-col bg-background">
      <TeamHeader />
      <main className="mx-auto w-full max-w-5xl flex-1 px-5 py-10">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <h1 className="font-headline text-3xl">Dados da competiÃ§Ã£o</h1>
          <span className="flex items-center gap-2 text-sm text-muted-foreground">
            <CheckCircle2 className="size-4" />
            {health.data
              ? "ServiÃ§o disponÃ­vel"
              : health.isPending
                ? "Verificando serviço…"
                : "ServiÃ§o indisponÃ­vel"}
          </span>
        </div>
        <div className="my-6 flex flex-wrap items-center gap-3">
          <Select
            value={catalog}
            onValueChange={(v) => {
              void navigate({ to: ".", search: { catalog: v } });
              setEditing(false);
              setCreating(false);
            }}
          >
            <SelectTrigger className="w-56">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {catalogs.map((c) => (
                <SelectItem key={c} value={c}>
                  {catalogLabels[c]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button
            variant="outline"
            size="icon"
            title="Atualizar"
            aria-label="Atualizar"
            onClick={refresh}
          >
            <RefreshCw />
          </Button>
          {isAdmin && !["equipes", "inscricoes"].includes(catalog) && (
            <Button onClick={() => setCreating(true)}>
              <Plus />
              Novo registro
            </Button>
          )}
        </div>
        {(catalog === "noticias" || catalog === "largadas" || catalog === "eventos") && (
          <p className="mb-5 text-sm text-muted-foreground">
            {catalog === "largadas"
              ? "Edite a dist�ncia e a rodada do resultado. A ordem da prova é recalculada automaticamente pela dist�ncia; não é necessário editar uma classificação separada."
              : catalog === "eventos"
                ? "Edite os dados do evento e a lista de horários da programação."
                : "Administradores podem criar, editar e excluir notícias publicadas no portal."}
          </p>
        )}
        {catalog === "inscricoes" && (
          <Button asChild variant="outline" className="mb-5">
            <Link to="/inscricoes">Gerenciar inscriÃ§Ãµes</Link>
          </Button>
        )}
        {catalog === "equipes" && (
          <p className="mb-5 text-sm text-muted-foreground">
            CriaÃ§Ã£o de equipes indisponÃ­vel enquanto o pedido de aprovação não estiver aprovado.
          </p>
        )}
        {catalog === "largadas" && (
          <form
            className="mb-5 flex flex-wrap items-end gap-3"
            onSubmit={(e) => {
              e.preventDefault();
              const f = new FormData(e.currentTarget);
              void navigate({
                to: ".",
                search: {
                  catalog,
                  ...(Number(f.get("round")) > 0 ? { round: Number(f.get("round")) } : {}),
                  ...(f.get("team") ? { team: String(f.get("team")) } : {}),
                },
              });
            }}
          >
            <label className="text-sm">
              Rodada
              <Input name="round" type="number" min={1} defaultValue={search.round ?? ""} />
            </label>
            <label className="text-sm">
              Equipe
              <Select value={search.team ?? ""} onValueChange={(team) => navigate({ to: ".", search: { catalog, ...(search.round ? { round: search.round } : {}), team } })}>
                <SelectTrigger className="w-56"><SelectValue placeholder="Todas as equipes" /></SelectTrigger>
                <SelectContent>{teamOptions.map((team) => <SelectItem key={team.value} value={team.value}>{team.label}</SelectItem>)}</SelectContent>
              </Select>
              <input type="hidden" name="team" value={search.team ?? ""} />
            </label>
            <Button type="submit" variant="outline">
              Consultar
            </Button>
            <Button
              variant="ghost"
              type="button"
              onClick={() => navigate({ to: ".", search: { catalog } })}
            >
              Todas
            </Button>
          </form>
        )}
        {filtered.error && (
          <p role="alert" className="mb-5 text-destructive">
            {filtered.error.message}
          </p>
        )}
        <div className="overflow-x-auto border-y border-border">
          <table className="w-full text-left">
            <caption className="sr-only">{catalogLabels[catalog]}</caption>
            <thead>
              <tr className="text-xs uppercase text-muted-foreground">
                <th className="py-3">Registro</th>
                <th className="py-3">Identificador</th>
                <th className="py-3 text-right">Consultar</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r, i) => (
                <tr key={field(r, "id", "idGoogle") || i} className="border-t border-border">
                  <td className="max-w-sm py-3 pr-4 font-semibold">
                    {catalog === "largadas"
                      ? teamNameById.get(field(r, "equipe", "team_id", "teamId")) || "Equipe não encontrada"
                      : field(r, "nome", "titulo", "uc", "equipe", "team_id") || `Registro ${i + 1}`}
                  </td>
                  <td className="break-all py-3 text-sm text-muted-foreground">
                    {field(r, "id", "idGoogle")}
                  </td>
                  <td className="py-3 text-right">
                    <Button
                      variant="ghost"
                      size="icon"
                      title="Ver registro"
                      aria-label={`Ver ${field(r, "nome", "titulo", "uc") || `registro ${i + 1}`}`}
                      onClick={() => show(r)}
                    >
                      <Eye />
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!rows.length && <p className="py-8 text-muted-foreground">Nenhum registro encontrado.</p>}
        {id && (
          <section className="mt-8 border-t border-border pt-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-display text-xl font-bold">Detalhes do registro</h2>
              {canEdit && detail.data && (
                <div className="flex gap-2">
                  <Button variant="outline" onClick={() => setEditing(true)}>
                    <Pencil />
                    Editar
                  </Button>
                  {isAdmin && (
                    <Button
                      variant="destructive"
                      onClick={async () => {
                        if (!window.confirm("Excluir este registro permanentemente?")) return;
                        await deleteRecord(catalog, id);
                        await refresh();
                        await navigate({ to: ".", search: { catalog } });
                        toast.success("Registro excluído.");
                      }}
                    >
                      <Trash2 />
                      Excluir
                    </Button>
                  )}
                </div>
              )}
            </div>
            {detail.isPending ? (
              <p className="mt-5 text-muted-foreground">Carregando…</p>
            ) : detail.error ? (
              <p className="mt-5 text-destructive" role="alert">
                {detail.error.message}
              </p>
            ) : (
              <dl className="mt-5 grid gap-4 sm:grid-cols-2">
                {Object.entries(detail.data ?? {}).map(([k, v]) => (
                  <div key={k} className="min-w-0">
                    <dt className="text-xs font-bold uppercase text-muted-foreground">
                      {fieldLabels[k] ?? k}
                    </dt>
                    <dd className="mt-1 break-words whitespace-pre-wrap">
                      {Array.isArray(v)
                        ? v
                            .map((x) =>
                              typeof x === "object" ? field(x as Raw, "nome", "id") : String(x),
                            )
                            .join(", ")
                        : ["equipe", "team_id", "teamId"].includes(k) && catalog === "largadas"
                          ? teamNameById.get(String(v)) ?? "Equipe não encontrada"
                        : typeof v === "boolean"
                          ? v
                            ? "Sim"
                            : "NÃ£o"
                          : String(v ?? "—")}
                    </dd>
                  </div>
                ))}
              </dl>
            )}
            {catalog === "equipes" && (
              <div className="mt-6">
                <h3 className="font-bold">Integrantes</h3>
                {members.error && <p className="mt-3 text-destructive">{members.error.message}</p>}
                <ul className="mt-3 divide-y divide-border">
                  {members.data?.map((r, i) => (
                    <li key={i} className="py-3">
                      {field(r, "nome", "full_name", "user_id", "idGoogle", "id")}
                    </li>
                  ))}
                </ul>
                {canManageTeam && (
                  <div className="mt-4 flex flex-wrap gap-3">
                    <Button variant="outline" onClick={() => setAdding(true)}>
                      <Plus />
                      Adicionar integrante
                    </Button>
                    <Button variant="outline" onClick={() => setReplacing(true)}>
                      <Pencil />
                      Substituir integrante
                    </Button>
                  </div>
                )}
                {!canManageTeam && (
                  <p className="mt-4 text-muted-foreground">
                    Somente o capitÃ£o desta equipe ou um administrador confirmado pode alterar
                    integrantes.
                  </p>
                )}
              </div>
            )}
            {catalog === "inscricoes" && (
              <p className="mt-5 text-muted-foreground">
                ConfirmaÃ§Ã£o de presenÃ§a indisponÃ­vel: o serviÃ§o ainda nÃ£o registra essa
                informaÃ§Ã£o.
              </p>
            )}
            {notice && (
              <p className="mt-5 text-success" role="status">
                {notice}
              </p>
            )}
          </section>
        )}
      </main>
      <InstitutionalFooter />
      <Dialog
        open={creating || editing}
        onOpenChange={(v) => {
          if (!v) {
            setCreating(false);
            setEditing(false);
          }
        }}
      >
        <DialogContent className="max-h-[85dvh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {creating ? "Novo registro" : "Editar registro"} · {catalogLabels[catalog]}
            </DialogTitle>
          </DialogHeader>
          <RecordForm
            key={`${catalog}-${id}-${creating}`}
            fields={(recordFields[catalog] ?? []).map((f) =>
              catalog === "largadas" && f.key === "equipe"
                ? { ...f, type: "select", options: teamOptions }
                : f,
            )}
            initial={editing ? editableInitial(catalog, detail.data) : {}}
            onSave={async (body) => {
              if (creating) await createRecord(catalog, body);
              else await updateRecord(catalog, id, body);
              await refresh();
              setCreating(false);
              setEditing(false);
              toast.success("Registro salvo.");
            }}
          />
        </DialogContent>
      </Dialog>
      <Dialog
        open={canManageTeam && (adding || replacing)}
        onOpenChange={(v) => {
          if (!v) {
            setAdding(false);
            setReplacing(false);
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {replacing ? "Substituir integrante" : "Adicionar integrante"}
            </DialogTitle>
          </DialogHeader>
          <RecordForm
            key={`${adding}-${replacing}`}
            fields={[
              ...(replacing
                ? [{ key: "previous", label: "Identificador do integrante atual", required: true }]
                : []),
              {
                key: "user_id",
                label: "Identificador da conta do novo integrante",
                required: true,
              },
            ]}
            onSave={async (body) => {
              if (replacing)
                await replaceMember(id, String(body["previous"]), String(body["user_id"]));
              else await addMember(id, String(body["user_id"]));
              await refresh();
              setAdding(false);
              setReplacing(false);
              toast.success("Integrantes atualizados.");
            }}
          />
        </DialogContent>
      </Dialog>
    </div>
  );
}
