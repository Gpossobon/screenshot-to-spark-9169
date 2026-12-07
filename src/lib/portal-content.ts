import { queryOptions } from "@tanstack/react-query";
import { apiJson } from "./mt-api";
import { buildStandings, type Race } from "./portal-rules";

/**
 * Content for the public portal. Every payload says where it came from:
 * "demo" content is only for previewing the layout and is labelled as such
 * on screen. To go live, replace a queryFn with the real API call and return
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
  edition: "Edição 2026",
  startsAt: null,
  endsAt: null,
  location: null,
};

export function mapApiEvent(raw: RawTeam): EventInfo {
  return {
    ...EVENT,
    edition: str(raw["edicao"]).trim() || EVENT.edition,
    startsAt: validDate(str(raw["data"])),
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
    publishedAt: validDate(str(raw["dataPublicacao"])) || "",
    image: validImage(str(raw["imagemUrl"])) || "",
  };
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
      category: "Distância",
      status: "realizada",
      scoringKnown: false,
      results: starts.map((r, index) => ({
        teamSlug: str(r["equipe"]),
        position: r["dns"] || r["noShow"] ? 0 : index + 1,
        points: 0,
        mark: r["noShow"]
          ? "Não compareceu"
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
        const rows = await apiJson<RawTeam[]>("/eventos");
        return rows[0] ? mapApiEvent(rows[0]) : EVENT;
      },
      retry: false,
    }),
  schedule: () =>
    queryOptions({
      queryKey: ["portal", "schedule"],
      queryFn: async (): Promise<Sourced<ScheduleItem[]>> => ({ source: "official", items: [] }),
    }),
  teams: () =>
    queryOptions({
      queryKey: ["portal", "teams"],
      queryFn: async (): Promise<Sourced<Team[]>> => ({
        source: "official",
        items: (await apiJson<RawTeam[]>("/equipes")).map(mapApiTeam),
      }),
      retry: false,
    }),
  races: () =>
    queryOptions({
      queryKey: ["portal", "races"],
      queryFn: async (): Promise<Sourced<Race[]>> => ({
        source: "official",
        items: mapApiStarts(await apiJson<RawTeam[]>("/largadas")),
      }),
      retry: false,
    }),
  news: () =>
    queryOptions({
      queryKey: ["portal", "news"],
      queryFn: async (): Promise<Sourced<NewsItem[]>> => ({
        source: "official",
        items: (await apiJson<RawTeam[]>("/noticias"))
          .map(mapApiNews)
          .filter((n) => n.title)
          .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt)),
      }),
      retry: false,
    }),
};

async function readPublicList(path: string) {
  const { apiFetch } = await import("./api-client");
  const response = await apiFetch(path);
  if (response.status === 401 || response.status === 403) return { rows: [], unavailable: true };
  if (!response.ok) throw new Error(`api-public-${response.status}`);
  return { rows: extractTeamList(await response.json()), unavailable: false };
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
  if (!iso || !Number.isFinite(Date.parse(iso))) return "Data não informada";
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
const personId = (v: RawTeam) => str(v["idGoogle"] ?? v["user_id"] ?? v["id"]).trim();

/** Resolves a stored captain UID through the team's member records. */
export function captainNameFromMembers(captain: unknown, members: RawTeam[]): string {
  if (captain && typeof captain === "object") return personName(captain).trim();
  const id = str(captain).trim();
  const member = members.find((row) => personId(row) === id);
  if (member) return personName(member).trim();
  return id.includes(" ") ? id : "";
}

/** Maps one team from GET /equipes, accepting Portuguese or English field names. */
export function mapApiTeam(raw: RawTeam, index: number, memberRecords?: RawTeam[]): Team {
  // Some stored documents have accidental whitespace in keys and values.
  const fields = Object.fromEntries(Object.entries(raw).map(([key, value]) => [key.trim(), value]));
  const name = str(fields["nome"] ?? fields["name"]).trim() || `Equipe ${index + 1}`;
  const rawMembers = (fields["integrantes"] ?? fields["membros"] ?? fields["members"]) as unknown;
  const members = Array.isArray(rawMembers)
    ? rawMembers
        .map(personName)
        .map((member) => member.trim())
        .filter(Boolean)
    : [];
  const tones: EmblemTone[] = ["brand", "ink", "steel"];
  return {
    slug: str(fields["slug"] ?? fields["id"]).trim() || name.toLowerCase().replace(/\s+/g, "-"),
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
    captain: memberRecords
      ? captainNameFromMembers(fields["capitao"] ?? fields["captain"], memberRecords)
      : personName(fields["capitao"] ?? fields["captain"]).trim(),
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
 * Browser-only: GET /equipes with the stored session (cookie + X-CSRF-Token).
 * The API contract defines this as one unpaginated request returning all teams.
 */
export const apiTeamsQueryOptions = () =>
  queryOptions({
    queryKey: ["api", "equipes"],
    queryFn: async (): Promise<Team[]> => {
      const { apiFetch } = await import("./api-client");
      const res = await apiFetch("/equipes");
      if (res.status === 401) throw new Error("UNAUTHENTICATED");
      if (!res.ok) throw new Error(`api-equipes-${res.status}`);
      const payload = (await res.json()) as unknown;
      return Promise.all(
        extractTeamList(payload).map(async (raw, index) => {
          const team = mapApiTeam(raw, index);
          const members = await apiJson<RawTeam[]>(
            `/equipes/${encodeURIComponent(team.slug)}/integrantes`,
          );
          return mapApiTeam(raw, index, members);
        }),
      );
    },
    retry: false,
  });
