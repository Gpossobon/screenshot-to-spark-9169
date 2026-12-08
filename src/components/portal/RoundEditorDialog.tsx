import { useEffect, useMemo, useState } from "react";
import { Plus, Save, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { FormAlert } from "@/components/auth/FormAlert";
import { listFirestoreRows } from "@/lib/firestore-data";
import { saveRoundResults, type RoundTeamResult } from "@/lib/api-endpoints";
import { field, type Raw } from "@/lib/mt-api";
import type { Team } from "@/lib/portal-content";
import { useQueryClient } from "@tanstack/react-query";

type Draft = Omit<RoundTeamResult, "distance"> & { distance: string };
const bool = (value: unknown) => value === true || value === 1 || value === "true";
const roundOf = (row: Raw) => Number(row["rodada"]);

export function RoundEditorDialog({
  round,
  teams,
  open,
  onOpenChange,
}: {
  round: number;
  teams: Team[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const client = useQueryClient();
  const [drafts, setDrafts] = useState<Draft[]>([]);
  const [existing, setExisting] = useState<Raw[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [newTeam, setNewTeam] = useState("");
  const byId = useMemo(
    () => new Map(teams.flatMap((team) => [[team.firestoreId || team.slug, team], [team.slug, team]])),
    [teams],
  );
  const available = teams.filter(
    (team) => !drafts.some((draft) => draft.teamId === (team.firestoreId || team.slug)),
  );

  useEffect(() => {
    if (!open) return;
    let active = true;
    setLoading(true);
    setError("");
    setNewTeam("");
    void listFirestoreRows("largadas")
      .then((rows) => {
        if (!active) return;
        const starts = rows.filter((row) => roundOf(row as Raw) === round);
        const unique = new Map<string, Draft>();
        for (const raw of starts) {
          const row = raw as Raw;
          const teamId = field(row, "equipe", "team_id", "teamId");
          if (!teamId) continue;
          unique.set(teamId, {
            teamId,
            attended: !bool(row["noShow"]),
            dns: bool(row["dns"]),
            distance: row["distancia"] === undefined ? "" : String(row["distancia"]),
          });
        }
        setExisting(starts as Raw[]);
        setDrafts([...unique.values()]);
      })
      .catch((reason) => setError(reason instanceof Error ? reason.message : "Não foi possível carregar a rodada."))
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [open, round]);

  function update(index: number, patch: Partial<Draft>) {
    setDrafts((current) => current.map((draft, i) => (i === index ? { ...draft, ...patch } : draft)));
  }

  function addTeam() {
    if (!newTeam || drafts.some((draft) => draft.teamId === newTeam)) return;
    setDrafts((current) => [...current, { teamId: newTeam, attended: true, dns: false, distance: "" }]);
    setNewTeam("");
  }

  async function save() {
    if (saving) return;
    setSaving(true);
    setError("");
    try {
      if (drafts.some((entry) => entry.attended && !entry.dns && entry.distance.trim() === "")) {
        throw new Error("Informe a distância para cada equipe que compareceu.");
      }
      await saveRoundResults(
        round,
        drafts.map((entry) => ({ ...entry, distance: Number(entry.distance) })),
        existing,
      );
      await Promise.all([
        client.invalidateQueries({ queryKey: ["portal"] }),
        client.invalidateQueries({ queryKey: ["firestore-largadas"] }),
        client.invalidateQueries({ queryKey: ["api-largadas"] }),
      ]);
      toast.success(`Resultados da rodada ${round} salvos.`);
      onOpenChange(false);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Não foi possível salvar a rodada.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[88dvh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Editar rodada {round}</DialogTitle>
          <DialogDescription>
            Adicione as equipes da rodada, marque quem compareceu e informe a distância percorrida.
          </DialogDescription>
        </DialogHeader>

        {error && <FormAlert tone="error">{error}</FormAlert>}
        {loading ? (
          <p className="py-6 text-sm text-muted-foreground">Carregando equipes da rodada…</p>
        ) : (
          <div className="space-y-4">
            {drafts.length ? (
              <div className="space-y-3">
                {drafts.map((draft, index) => (
                  <div key={draft.teamId} className="grid gap-3 rounded-lg border border-border p-4 sm:grid-cols-[minmax(0,1fr)_auto_32px] sm:items-center">
                    <div className="min-w-0">
                      <p className="truncate font-semibold">{byId.get(draft.teamId)?.name ?? draft.teamId}</p>
                      <p className="truncate text-xs text-muted-foreground">{draft.teamId}</p>
                    </div>
                    <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
                      <label className="flex items-center gap-2 text-sm">
                        <Checkbox
                          checked={draft.attended}
                          onCheckedChange={(value) => update(index, { attended: value === true, ...(value === true ? {} : { dns: false }) })}
                        />
                        Compareceu
                      </label>
                      <label className="flex items-center gap-2 text-sm text-muted-foreground">
                        <Checkbox
                          checked={draft.dns}
                          disabled={!draft.attended}
                          onCheckedChange={(value) => update(index, { dns: value === true })}
                        />
                        DNS
                      </label>
                      <div className="flex items-center gap-2">
                        <Label htmlFor={`distance-${round}-${index}`} className="whitespace-nowrap text-sm">Distância (m)</Label>
                        <Input
                          id={`distance-${round}-${index}`}
                          className="w-24"
                          type="number"
                          min="0"
                          step="any"
                          value={draft.distance}
                          disabled={!draft.attended || draft.dns}
                          onChange={(event) => update(index, { distance: event.target.value })}
                        />
                      </div>
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      aria-label={`Remover ${byId.get(draft.teamId)?.name ?? "equipe"} da rodada`}
                      onClick={() => setDrafts((current) => current.filter((_, i) => i !== index))}
                    >
                      <Trash2 aria-hidden="true" />
                    </Button>
                  </div>
                ))}
              </div>
            ) : (
              <p className="rounded-lg border border-dashed border-border px-4 py-8 text-center text-sm text-muted-foreground">
                Ainda não há equipes nesta rodada. Adicione as equipes que participaram.
              </p>
            )}

            <div className="flex flex-col gap-2 sm:flex-row">
              <Select value={newTeam} onValueChange={setNewTeam}>
                <SelectTrigger aria-label="Selecionar equipe para adicionar" className="flex-1">
                  <SelectValue placeholder="Selecionar equipe" />
                </SelectTrigger>
                <SelectContent>
                  {available.map((team) => (
                    <SelectItem key={team.firestoreId || team.slug} value={team.firestoreId || team.slug}>{team.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Button type="button" variant="outline" onClick={addTeam} disabled={!newTeam}>
                <Plus aria-hidden="true" /> Adicionar equipe
              </Button>
            </div>
          </div>
        )}

        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={saving}>
            Cancelar
          </Button>
          <Button type="button" onClick={save} disabled={loading || saving}>
            <Save aria-hidden="true" /> {saving ? "Salvando…" : "Salvar rodada"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
