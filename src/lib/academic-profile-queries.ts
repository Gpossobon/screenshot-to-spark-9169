import { queryOptions } from "@tanstack/react-query";
import { requireCurrentUser } from "./firebase-auth";
import { findFirestoreRow, getFirestoreRow, isFirestoreAdmin } from "./firestore-data";
import type { AcademicProfileInput } from "./academic-profile";
import type { Raw } from "./mt-api";

export const academicProfileKey = (userId: string) => ["academic-profile", userId] as const;
export type AcademicProfileRow = { full_name: string; ra: string; campus: string; turma: string };
export function mapAcademicProfile(d: Raw): AcademicProfileRow {
  return {
    full_name: String(d["nome"] ?? d["full_name"] ?? ""),
    ra: String(d["ra"] ?? ""),
    campus: String(d["campus"] ?? ""),
    turma: String(d["turma"] ?? ""),
  };
}
export const academicProfileQueryOptions = (userId: string) =>
  queryOptions({
    queryKey: academicProfileKey(userId),
    queryFn: async (): Promise<AcademicProfileRow | null> => {
      const user = await requireCurrentUser();
      if (user.id !== userId && !(await isFirestoreAdmin(user.id)))
        throw new Error("NOT_AUTHORIZED");
      const data =
        (await getFirestoreRow("alunos", userId)) ??
        (await findFirestoreRow("alunos", "idGoogle", userId)) ??
        (await findFirestoreRow("alunos", "uid", userId));
      return data ? mapAcademicProfile(data as Raw) : null;
    },
    retry: false,
  });

export async function saveAcademicProfile(userId: string, values: AcademicProfileInput) {
  const user = await requireCurrentUser();
  if (user.id !== userId) throw new Error("NOT_AUTHORIZED");
  const { setDoc, updateDoc, doc } = await import("firebase/firestore");
  const { fbDb } = await import("@/integrations/firebase/client");
  const existing =
    (await getFirestoreRow("alunos", userId)) ??
    (await findFirestoreRow("alunos", "idGoogle", userId)) ??
    (await findFirestoreRow("alunos", "uid", userId));
  const reference = doc(fbDb(), "alunos", typeof existing?.id === "string" ? existing.id : userId);
  const write = {
    nome: values.full_name,
    ra: values.ra,
    campus: values.campus,
    turma: values.turma,
  };
  if (existing) await updateDoc(reference, write);
  else await setDoc(reference, write);
  return mapAcademicProfile({
    nome: values.full_name,
    ra: values.ra,
    campus: values.campus,
    turma: values.turma,
  });
}
