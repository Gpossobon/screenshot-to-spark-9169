import { useState, type FormEvent } from "react";
import { Save, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { FormAlert } from "@/components/auth/FormAlert";
import type { DataField } from "@/lib/api-catalog-config";
import type { Raw } from "@/lib/mt-api";
export function RecordForm({
  fields,
  initial = {},
  onSave,
}: {
  fields: DataField[];
  initial?: Raw;
  onSave: (body: Raw) => Promise<void>;
}) {
  const [values, setValues] = useState<Raw>(
    Object.fromEntries(
      fields.map((f) => [f.key, initial[f.key] ?? (f.type === "checkbox" ? false : "")]),
    ),
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function submit(e: FormEvent) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const body: Raw = {};
      for (const f of fields) {
        const v = values[f.key];
        if (v === "" && !f.required) continue;
        body[f.key] =
          f.type === "number"
            ? Number(v)
            : f.type === "datetime-local" && v
              ? new Date(String(v)).toISOString()
              : v;
      }
      await onSave(body);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Não foi possível salvar.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <form onSubmit={submit} className="space-y-4">
      {error && <FormAlert tone="error">{error}</FormAlert>}
      {fields.map((f) => (
        <div key={f.key} className="space-y-2">
          <Label htmlFor={`record-${f.key}`}>{f.label}</Label>
          {f.type === "checkbox" ? (
            <Checkbox
              id={`record-${f.key}`}
              checked={values[f.key] === true}
              onCheckedChange={(v) => setValues((s) => ({ ...s, [f.key]: v === true }))}
            />
          ) : f.type === "textarea" ? (
            <Textarea
              id={`record-${f.key}`}
              required={f.required}
              value={String(values[f.key] ?? "")}
              onChange={(e) => setValues((s) => ({ ...s, [f.key]: e.target.value }))}
            />
          ) : (
            <Input
              id={`record-${f.key}`}
              type={f.type ?? "text"}
              required={f.required}
              min={f.key === "rodada" ? 1 : f.type === "number" ? 0 : undefined}
              step={f.key === "distancia" ? "any" : f.type === "number" ? 1 : undefined}
              value={String(values[f.key] ?? "")}
              onChange={(e) => setValues((s) => ({ ...s, [f.key]: e.target.value }))}
            />
          )}
        </div>
      ))}
      <Button type="submit" disabled={busy}>
        {busy ? <Loader2 className="animate-spin" /> : <Save />}Salvar
      </Button>
    </form>
  );
}
