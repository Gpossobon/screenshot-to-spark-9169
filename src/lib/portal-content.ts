import { queryOptions } from "@tanstack/react-query";
import { buildStandings, type Race } from "./portal-rules";
import { listFirestoreRows } from "./firestore-data";

/**
 * Content for the public portal. Every payload says where it came from:
 * "demo" content is only for previewing the layout and is labelled as such
 * on screen. Production portal content is read directly from Firestore and returns
 * `source: "official"` — the pages need no other change.
 */
export type ContentSource = "demo" | "official";
export type Sourced<T> = { source: ContentSource; items: T; unavailable?: boolean };

export type EventInfo = {
  name: string;
  edition: string;
  /** ISO date-time; null until the organisers announce it. */
  startsAt: string | null;
  endsAt: string | null;
  location: string | null;
};

export type ScheduleItem = {
  time: string | null;
  title: string;
  description: string;
  stage?: string;
};

export type EmblemTone = "brand" | "ink" | "steel";

export type Team = {
  slug: string;
  firestoreId: string;
  name: string;
  abbreviation: string;
  tone: EmblemTone;
  /** Absolute URL of the team logo, when the team has one. */
  logoUrl: string | null;
  captain: string;
  members: string[];
  course: string;
};

export type NewsCategory = string;

export type NewsItem = {
  id: string;
  title: string;
  summary: string;
  category: NewsCategory;
  publishedAt: string;
  image: string;
};

const EVENT: EventInfo = {
  name: "MouseTrap Car Race",
  edition: "EdiÃ§Ã£o 2026",
  startsAt: null,
  endsAt: null,
  location: null,
};

export function mapApiEvent(raw: RawTeam): EventInfo {
  return {
    ...EVENT,
    name: str(raw["nome"] ?? raw["name"]).trim() || EVENT.name,
    edition: str(raw["edicao"]).trim() || EVENT.edition,
    startsAt: validDate(dateString(raw["data"])),
    endsAt: validDate(dateString(raw["dataFim"] ?? raw["fim"] ?? raw["endsAt"])),
    location: str(raw["local"]).trim() || null,
  };
}
function validDate(value: string): string | null {
  return value && Number.isFinite(Date.parse(value)) ? value : null;
}
export function mapApiNews(raw: RawTeam): NewsItem {
  return {
    id: str(raw["id"]),
    title: str(raw["titulo"]).trim(),
    summary: str(raw["texto"]),
    category: str(raw["categoria"]) || "Comunicado oficial",
    publishedAt: validDate(dateString(raw["dataPublicacao"])) || "",
    image: validImage(str(raw["imagemUrl"])) || "",
  };
}
function dateString(value: unknown): string {
  if (value instanceof Date) return value.toISOString();
  if (
    value &&
    typeof value === "object" &&
    "toDate" in value &&
    typeof value.toDate === "function"
  ) {
    const date = value.toDate();
    return date instanceof Date ? date.toISOString() : "";
  }
  return str(value);
}
export function validImage(value: string): string | null {
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:" ? value : null;
  } catch {
    return null;
  }
}
/** Only distance order within each round is documented. No championship points are invented. */
export function mapApiStarts(rows: RawTeam[]): Race[] {
  const rounds = [...new Set(rows.map((r) => Number(r["rodada"])))]
    .filter(Number.isFinite)
    .sort((a, b) => a - b);
  return rounds.map((round) => {
    const starts = rows
      .filter((r) => Number(r["rodada"]) === round)
      .sort(
        (a, b) =>
          Number(Boolean(a["dns"] || a["noShow"])) - Number(Boolean(b["dns"] || b["noShow"])) ||
          Number(b["distancia"] ?? 0) - Number(a["distancia"] ?? 0),
      );
    return {
      id: `rodada-${round}`,
      name: `Rodada ${round}`,
      category: "DistÃ¢ncia",
      status: "realizada",
      scoringKnown: false,
      results: starts.map((r, index) => ({
        teamSlug: str(r["equipe"]),
        position: r["dns"] || r["noShow"] ? 0 : index + 1,
        points: 0,
        mark: r["noShow"]
          ? "NÃ£o compareceu"
          : r["dns"]
            ? "DNS"
            : `${Number(r["distancia"] ?? 0).toLocaleString("pt-BR")} m`,
      })),
    };
  });
}
export const portalQueries = {
  event: () =>
    queryOptions({
      queryKey: ["portal", "event"],
      queryFn: async () => {
        const result = await readPublicList("/eventos");
        return result.rows[0] ? mapApiEvent(result.rows[0]) : EVENT;
      },
      retry: false,
    }),
  schedule: () =>
    queryOptions({
      queryKey: ["portal", "schedule"],
      queryFn: async (): Promise<Sourced<ScheduleItem[]>> => {
        const event = (await readPublicList("/eventos")).rows[0];
        const raw = event?.["programacao"] ?? event?.["cronograma"] ?? event?.["schedule"];
        const entries = Array.isArray(raw) ? raw : [];
        return {
          source: "official",
          items: entries
            .map((entry) => {
              const item = entry as RawTeam;
              return {
                time: str(item["horario"] ?? item["time"]) || null,
                title: str(item["titulo"] ?? item["nome"] ?? item["title"]),
                description: str(item["descricao"] ?? item["description"]),
                ...(str(item["etapa"] ?? item["stage"])
                  ? { stage: str(item["etapa"] ?? item["stage"]) }
                  : {}),
              };
            })
            .filter((item) => item.title),
        };
      },
      retry: false,
    }),
  teams: () =>
    queryOptions({
      queryKey: ["portal", "teams"],
      queryFn: async (): Promise<Sourced<Team[]>> => {
        const result = await readPublicList("/equipes");
        return {
          source: "official",
          items: result.rows.map(mapApiTeam),
          ...(result.unavailable ? { unavailable: true } : {}),
        };
      },
      retry: false,
    }),
  races: () =>
    queryOptions({
      queryKey: ["portal", "races"],
      queryFn: async (): Promise<Sourced<Race[]>> => {
        const result = await readPublicList("/largadas");
        return {
          source: "official",
          items: mapApiStarts(result.rows),
          ...(result.unavailable ? { unavailable: true } : {}),
        };
      },
      retry: false,
    }),
  news: () =>
    queryOptions({
      queryKey: ["portal", "news"],
      queryFn: async (): Promise<Sourced<NewsItem[]>> => {
        const result = await readPublicList("/noticias");
        return {
          source: "official",
          items: result.rows
            .map(mapApiNews)
            .filter((n) => n.title)
            .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt)),
          ...(result.unavailable ? { unavailable: true } : {}),
        };
      },
      retry: false,
    }),
};

async function readPublicList(path: string) {
  const name = path.replace(/^\//, "").split("/")[0] ?? "";
  return { rows: await listFirestoreRows(name), unavailable: false };
}

/** Anonymous classification reads never redirect visitors to the admin login. */
export const publicClassificationQueries = {
  teams: () =>
    queryOptions({
      queryKey: ["portal", "public-classification", "teams"],
      queryFn: async (): Promise<Sourced<Team[]>> => {
        const result = await readPublicList("/equipes");
        return {
          source: "official",
          items: result.rows.map(mapApiTeam),
          ...(result.unavailable ? { unavailable: true } : {}),
        };
      },
      retry: false,
    }),
  races: () =>
    queryOptions({
      queryKey: ["portal", "public-classification", "races"],
      queryFn: async (): Promise<Sourced<Race[]>> => {
        const result = await readPublicList("/largadas");
        return {
          source: "official",
          items: mapApiStarts(result.rows),
          ...(result.unavailable ? { unavailable: true } : {}),
        };
      },
      retry: false,
    }),
};

/** Standings are always derived from race results, never stored separately. */
export function standingsFrom(teams: Sourced<Team[]>, races: Sourced<Race[]>) {
  return {
    source: teams.source === "official" && races.source === "official" ? "official" : "demo",
    items: buildStandings(
      teams.items.map((t) => t.slug),
      races.items,
    ),
  } satisfies Sourced<ReturnType<typeof buildStandings>>;
}

export function formatPublishedAt(iso: string) {
  if (!iso || !Number.isFinite(Date.parse(iso))) return "Data nÃ£o informada";
  return new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(iso.length === 10 ? `${iso}T12:00:00Z` : iso));
}

type RawTeam = Record<string, unknown>;
const str = (v: unknown) => (typeof v === "string" ? v : typeof v === "number" ? String(v) : "");
const personName = (v: unknown) =>
  typeof v === "string"
    ? v
    : v && typeof v === "object"
      ? str((v as RawTeam)["nome"] ?? (v as RawTeam)["name"])
      : "";
const personId = (v: RawTeam) =>
  str(v["idGoogle"] ?? v["user_id"] ?? v["uid"] ?? v["id"]).trim();
const looksLikeUid = (value: string) => /^[A-Za-z0-9_-]{16,}$/.test(value);

function resolvePublicName(value: unknown, members?: RawTeam[]) {
  if (typeof value === "string") {
    const profile = members?.find((record) => personId(record) === value);
    if (profile) return personName(profile).trim() || "Integrante";
    return looksLikeUid(value) ? "Integrante" : value.trim();
  }
  return personName(value).trim() || "Integrante";
}

/** Resolves a stored captain UID through the team's member records. */
export function captainNameFromMembers(captain: unknown, members: RawTeam[]): string {
  if (captain && typeof captain === "object") {
    const name = personName(captain).trim();
    if (name) return name;
  }
  const id =
    captain && typeof captain === "object" ? personId(captain as RawTeam) : str(captain).trim();
  const member = members.find((row) => personId(row) === id);
  if (member) return personName(member).trim();
  return id.includes(" ") ? id : "";
}

/** Maps one team from GET /equipes, accepting Portuguese or English field names. */
export function mapApiTeam(raw: RawTeam, index: number, memberRecords?: RawTeam[]): Team {
  // Some stored documents have accidental whitespace in keys and values.
  const fields = Object.fromEntries(Object.entries(raw).map(([key, value]) => [key.trim(), value]));
  const name = str(fields["nome"] ?? fields["name"]).trim() || `Equipe ${index + 1}`;
  const rawMembers = (fields["integrantes"] ??
    fields["membros"] ??
    fields["members"] ??
    fields["memberIds"]) as unknown;
  const members = Array.isArray(rawMembers)
    ? rawMembers
        .map((member) => resolvePublicName(member, memberRecords))
    : [];
  const tones: EmblemTone[] = ["brand", "ink", "steel"];
  return {
    slug: str(fields["slug"] ?? fields["id"]).trim() || name.toLowerCase().replace(/\s+/g, "-"),
    firestoreId: str(fields["id"]).trim(),
    name,
    abbreviation:
      str(fields["sigla"] ?? fields["abbreviation"]) ||
      name
        .split(/\s+/)
        .slice(0, 2)
        .map((p) => p[0])
        .join("")
        .toUpperCase(),
    tone: tones[index % tones.length] ?? "brand",
    logoUrl: validImage(str(fields["logoUrl"] ?? fields["logotipoUrl"] ?? fields["logo"])),
    captain: captainNameFromMembers(
      fields["capitao"] ?? fields["captain"] ?? fields["captainId"],
      memberRecords ?? [],
    ),
    members,
    course: str(fields["curso"] ?? fields["course"] ?? fields["ies"]),
  };
}

/** Picks the team list out of a /equipes response, whatever wrapper it uses. */
export function extractTeamList(payload: unknown): RawTeam[] {
  const p = payload as RawTeam;
  if (Array.isArray(payload)) return payload as RawTeam[];
  if (Array.isArray(p["data"])) return p["data"] as RawTeam[];
  const inner = p["data"] as RawTeam | undefined;
  if (inner && Array.isArray(inner["equipes"])) return inner["equipes"] as RawTeam[];
  if (Array.isArray(p["equipes"])) return p["equipes"] as RawTeam[];
  return [];
}

/**
 * Portal teams are read from the public Firestore collection.
 */
export const apiTeamsQueryOptions = () =>
  queryOptions({
    queryKey: ["api", "equipes"],
    queryFn: async (): Promise<Team[]> => {
      const rows = await listFirestoreRows("equipes");
      return rows.map(mapApiTeam);
    },
    retry: false,
  });
