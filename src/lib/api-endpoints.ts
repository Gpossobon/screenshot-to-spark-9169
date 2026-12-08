import { queryOptions } from "@tanstack/react-query";
import { arrayUnion, collection, doc, serverTimestamp, writeBatch } from "firebase/firestore";
import { fbDb } from "@/integrations/firebase/client";
import { requireCurrentUser } from "./firebase-auth";
import { MAX_TEAM_SIZE, teamCaptainId } from "./team-rules";
import { field, type Raw } from "./mt-api";
import {
  findFirestoreRow,
  createFirestoreRow,
  getFirestoreRow,
  isFirestoreAdmin,
  listFirestoreRows,
  updateFirestoreRow,
} from "./firestore-data";

export const catalogs = [
  "alunos",
  "turmas",
  "professores",
  "eventos",
  "noticias",
  "largadas",
  "equipes",
  "inscricoes",
] as const;
export type Catalog = (typeof catalogs)[number];
export const catalogKey = (catalog: Catalog) => ["firestore-catalog", catalog] as const;

export const catalogQuery = (catalog: Catalog) =>
  queryOptions({
    queryKey: catalogKey(catalog),
    queryFn: async () => {
      if (catalog === "alunos" || catalog === "turmas" || catalog === "professores") {
        const user = await requireCurrentUser();
        if (!(await isFirestoreAdmin(user.id)))
          throw new Error("Somente administradores podem consultar este cadastro.");
      }
      if (catalog === "inscricoes") await requireCurrentUser();
      return listFirestoreRows(catalog) as Promise<Raw[]>;
    },
    retry: false,
  });

export const recordQuery = (catalog: Catalog, id: string) =>
  queryOptions({
    queryKey: [...catalogKey(catalog), id],
    queryFn: async () => {
      const row = await getFirestoreRow(catalog, id);
      if (!row) throw new Error("Registro não encontrado.");
      if (catalog === "alunos") {
        const user = await requireCurrentUser();
        if (
          user.id !== id &&
          field(row as Raw, "idGoogle", "uid") !== user.id &&
          !(await isFirestoreAdmin(user.id))
        )
          throw new Error("Acesso negado ao cadastro acadêmico.");
      }
      return row as Raw;
    },
    retry: false,
  });

export const membersQuery = (id: string) =>
  queryOptions({
    queryKey: ["firestore-integrantes", id],
    queryFn: async () => {
      const team = await getFirestoreRow("equipes", id);
      if (!team) return [] as Raw[];
      const entries =
        team["integrantes"] ?? team["membros"] ?? team["members"] ?? team["memberIds"];
      const captain = teamCaptainId(team);
      const values: unknown[] = Array.isArray(entries) ? entries : [];
      const ids = [
        ...new Set(
          [
            captain,
            ...values.map((v) =>
              typeof v === "string" ? v : field(v as Raw, "idGoogle", "user_id", "uid", "id"),
            ),
          ].filter(Boolean),
        ),
      ];
      return ids.map((uid) => ({ user_id: uid, nome: uid, idGoogle: uid })) as Raw[];
    },
    retry: false,
  });

export const startsByRoundQuery = (round: number) =>
  queryOptions({
    queryKey: ["firestore-largadas", "rodada", round],
    queryFn: async () =>
      (await listFirestoreRows("largadas")).filter(
        (row) => Number(row["rodada"]) === round,
      ) as Raw[],
    retry: false,
  });
export const startsByTeamQuery = (id: string) =>
  queryOptions({
    queryKey: ["firestore-largadas", "equipe", id],
    queryFn: async () =>
      (await listFirestoreRows("largadas")).filter(
        (row) => field(row as Raw, "equipe", "team_id", "teamId") === id,
      ) as Raw[],
    retry: false,
  });

async function requireAdmin() {
  const user = await requireCurrentUser();
  if (!(await isFirestoreAdmin(user.id)))
    throw new Error("Somente administradores podem realizar esta operação.");
  return user;
}

async function requireTeamManager(id: string) {
  const user = await requireCurrentUser();
  const team = await getFirestoreRow("equipes", id);
  if (!team) throw new Error("Equipe não encontrada.");
  const captain = teamCaptainId(team);
  if (captain !== user.id && !(await isFirestoreAdmin(user.id)))
    throw new Error("Somente o capitão ou um administrador pode alterar esta equipe.");
  return team;
}

async function validateMemberChange(id: string, uid: string, previous?: string) {
  const team = await requireTeamManager(id);
  const captain = teamCaptainId(team);
  const key =
    ["integrantes", "membros", "members", "memberIds"].find((k) => Array.isArray(team[k])) ??
    "integrantes";
  const entries: unknown[] = Array.isArray(team[key]) ? (team[key] as unknown[]) : [];
  const ids = entries.map((row) =>
    typeof row === "string" ? row : field(row as Raw, "idGoogle", "user_id", "uid", "id"),
  );
  const all = new Set([captain, ...ids].filter(Boolean));
  if (all.has(uid)) throw new Error("ALREADY_MEMBER");
  if (!previous && all.size >= MAX_TEAM_SIZE) throw new Error("TEAM_FULL");
  if (previous === captain) throw new Error("IS_CAPTAIN");
  if (previous && !all.has(previous)) throw new Error("O participante não pertence a esta equipe.");
  const others = await listFirestoreRows("equipes");
  if (
    others.some(
      (item) =>
        item["id"] !== id &&
        (teamCaptainId(item) === uid ||
          ["integrantes", "membros", "members", "memberIds"].some(
            (k) =>
              Array.isArray(item[k]) &&
              (item[k] as unknown[]).some((v) =>
                typeof v === "string"
                  ? v === uid
                  : field(v as Raw, "idGoogle", "user_id", "uid", "id") === uid,
              ),
          )),
    )
  )
    throw new Error("ALREADY_IN_TEAM");
  return { team, key, ids };
}

export async function addMember(id: string, user_id: string) {
  const { key } = await validateMemberChange(id, user_id);
  await updateFirestoreRow("equipes", id, { [key]: arrayUnion(user_id) });
}
export async function replaceMember(id: string, previous: string, user_id: string) {
  const { key, ids } = await validateMemberChange(id, user_id, previous);
  await updateFirestoreRow("equipes", id, {
    [key]: [...ids.filter((member) => member !== previous), user_id],
  });
}
export async function createRegistration(event_id: string, team_id: string) {
  if (!event_id || !team_id) throw new Error("Selecione o evento e a equipe.");
  await requireTeamManager(team_id);
  await createFirestoreRow("inscricoes", {
    event_id,
    team_id,
    status: "pending",
    created_at: serverTimestamp(),
  });
}

export async function createRecord(catalog: Catalog, body: Raw) {
  const user = await requireCurrentUser();
  if (catalog === "inscricoes")
    return createRegistration(field(body, "event_id"), field(body, "team_id"));
  if (catalog === "equipes")
    throw new Error("A criação de equipes depende da aprovação de capitão.");
  if (catalog === "alunos") {
    const existing =
      (await findFirestoreRow("alunos", "idGoogle", user.id)) ??
      (await findFirestoreRow("alunos", "uid", user.id));
    if (existing) throw new Error("O cadastro acadêmico já existe.");
    const id = field(body, "id", "uid", "idGoogle") || user.id;
    if (id !== user.id && !(await isFirestoreAdmin(user.id)))
      throw new Error("Acesso negado ao cadastro acadêmico.");
    const { id: _id, ...data } = body;
    await createFirestoreRow(catalog, data, id);
    return;
  }
  await requireAdmin();
  await createFirestoreRow(catalog, body);
}

export async function updateRecord(catalog: Catalog, id: string, body: Raw) {
  const user = await requireCurrentUser();
  if (catalog === "equipes") await requireTeamManager(id);
  else if (catalog === "alunos") {
    if (user.id !== id && !(await isFirestoreAdmin(user.id)))
      throw new Error("Acesso negado ao cadastro acadêmico.");
  } else await requireAdmin();
  await updateFirestoreRow(catalog, id, body);
}

export async function deleteRecord(catalog: Catalog, id: string) {
  await requireAdmin();
  const { deleteFirestoreRow } = await import("./firestore-data");
  await deleteFirestoreRow(catalog, id);
}

export type RoundTeamResult = {
  teamId: string;
  attended: boolean;
  dns: boolean;
  distance: number;
};

export async function saveRoundResults(round: number, entries: RoundTeamResult[], existing: Raw[]) {
  await requireAdmin();
  if (!Number.isInteger(round) || round < 1) throw new Error("Informe uma rodada válida.");
  if (entries.some((entry) => !entry.teamId.trim())) throw new Error("Selecione uma equipe.");
  if (new Set(entries.map((entry) => entry.teamId)).size !== entries.length)
    throw new Error("Cada equipe pode aparecer apenas uma vez na rodada.");
  if (entries.some((entry) => entry.attended && !entry.dns && (!Number.isFinite(entry.distance) || entry.distance < 0)))
    throw new Error("Informe uma distância válida para cada equipe presente.");

  const db = fbDb();
  const batch = writeBatch(db);
  const available = new Map<string, Raw[]>();
  for (const row of existing) {
    const teamId = field(row, "equipe", "team_id", "teamId");
    if (!teamId) continue;
    const group = available.get(teamId) ?? [];
    group.push(row);
    available.set(teamId, group);
  }

  const retained = new Set<string>();
  for (const entry of entries) {
    const matches = available.get(entry.teamId) ?? [];
    const current = matches.shift();
    const ref = current?.["id"]
      ? doc(db, "largadas", String(current["id"]))
      : doc(collection(db, "largadas"));
    if (current?.["id"]) retained.add(String(current["id"]));
    batch.set(
      ref,
      {
        equipe: entry.teamId,
        rodada: round,
        distancia: entry.attended && !entry.dns ? entry.distance : 0,
        dns: entry.attended && entry.dns,
        noShow: !entry.attended,
      },
      { merge: true },
    );
  }

  for (const row of existing) {
    const id = String(row["id"] ?? "");
    if (id && !retained.has(id)) batch.delete(doc(db, "largadas", id));
  }
  await batch.commit();
}
