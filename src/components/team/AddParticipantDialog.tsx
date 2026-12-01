import { Loader2, UserPlus } from "lucide-react";
import { useEffect, useState } from "react";
import { FormAlert } from "@/components/auth/FormAlert";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { MAX_TEAM_SIZE, translateTeamError } from "@/lib/team-rules";
export function AddParticipantDialog({
  open,
  onOpenChange,
  memberIds,
  memberCount,
  onAdd,
  replacingName,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  memberIds: string[];
  memberCount: number;
  onAdd: (uid: string) => Promise<void>;
  replacingName?: string;
}) {
  const [uid, setUid] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!open) {
      setUid("");
      setError("");
    }
  }, [open]);
  async function submit() {
    if (!uid.trim() || busy) return;
    setError("");
    if (memberIds.includes(uid.trim())) {
      setError("O participante já pertence à equipe.");
      return;
    }
    setBusy(true);
    try {
      await onAdd(uid.trim());
      onOpenChange(false);
    } catch (e) {
      setError(translateTeamError(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {replacingName ? "Substituir participante" : "Adicionar participante"}
          </DialogTitle>
          <DialogDescription>
            {replacingName
              ? `Substituir ${replacingName}.`
              : `${Math.max(0, MAX_TEAM_SIZE - memberCount)} vaga(s) disponível(is).`}
          </DialogDescription>
        </DialogHeader>
        <label className="space-y-2 text-sm font-semibold">
          Identificador da conta do participante
          <Input
            aria-label="Identificador da conta do participante"
            value={uid}
            onChange={(e) => setUid(e.target.value)}
            autoComplete="off"
          />
        </label>
        {error && <FormAlert tone="error">{error}</FormAlert>}
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={busy}>
            Cancelar
          </Button>
          <Button
            disabled={busy || !uid.trim() || (!replacingName && memberCount >= MAX_TEAM_SIZE)}
            onClick={submit}
          >
            {busy ? <Loader2 className="animate-spin" /> : <UserPlus />}
            {replacingName ? "Substituir" : "Adicionar"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
