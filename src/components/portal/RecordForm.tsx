import { useState, type FormEvent } from "react";
import { Save, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { FormAlert } from "@/components/auth/FormAlert";
import type { DataField } from "@/lib/api-catalog-config";
import type { Raw } from "@/lib/mt-api";

function toInputValue(type: DataField["type"], value: unknown) {
  if (type === "json") return JSON.stringify(value ?? [], null, 2);
  if (type === "datetime-local" && value) {
    const dateValue =
      value && typeof value === "object" && "toDate" in value && typeof value.toDate === "function"
        ? value.toDate()
        : value;
    const date = new Date(String(dateValue));
    if (!Number.isFinite(date.getTime())) return "";
    const local = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
    return local.toISOString().slice(0, 16);
  }
  return value ?? (type === "checkbox" ? false : "");
}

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
    Object.fromEntries(fields.map((f) => [f.key, toInputValue(f.type, initial[f.key])])),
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
        if (f.required && (v === "" || v === undefined || v === null))
          throw new Error(`Selecione ou preencha o campo "${f.label}".`);
        if (v === "" && !f.required) continue;
        if (f.type === "json") {
          let parsed: unknown;
          try {
            parsed = JSON.parse(String(v));
          } catch {
            throw new Error(`O campo "${f.label}" precisa conter JSON válido.`);
          }
          if (!Array.isArray(parsed))
            throw new Error(`O campo "${f.label}" precisa ser uma lista JSON.`);
          body[f.key] = parsed;
          continue;
        }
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
          ) : f.type === "select" ? (
            <Select value={String(values[f.key] ?? "")} onValueChange={(v) => setValues((s) => ({ ...s, [f.key]: v }))}>
              <SelectTrigger id={`record-${f.key}`}>
                <SelectValue placeholder={`Selecione ${f.label.toLocaleLowerCase("pt-BR")}`} />
              </SelectTrigger>
              <SelectContent>
                {(f.options ?? []).map((option) => (
                  <SelectItem key={option.value} value={option.value}>{option.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          ) : f.type === "textarea" || f.type === "json" ? (
            <Textarea
              id={`record-${f.key}`}
              required={f.required}
              className={f.type === "json" ? "min-h-64 font-mono text-xs" : undefined}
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
          {f.help && <p className="text-xs text-muted-foreground">{f.help}</p>}
        </div>
      ))}
      <Button type="submit" disabled={busy}>
        {busy ? <Loader2 className="animate-spin" /> : <Save />}Salvar
      </Button>
    </form>
  );
}
