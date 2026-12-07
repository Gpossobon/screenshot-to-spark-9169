import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  query,
  where,
  type DocumentData,
} from "firebase/firestore";
import { fbDb } from "@/integrations/firebase/client";

export type FirestoreRow = Record<string, unknown>;
const collectionNames: Record<string, string> = {
  eventos: "evento",
  professores: "professor",
};
export const firestoreCollection = (name: string) => collectionNames[name] ?? name;

export async function listFirestoreRows(name: string): Promise<FirestoreRow[]> {
  const snapshot = await getDocs(collection(fbDb(), firestoreCollection(name)));
  return snapshot.docs.map((item) => ({ ...item.data(), id: item.id }));
}

export async function getFirestoreRow(name: string, id: string): Promise<FirestoreRow | null> {
  const snapshot = await getDoc(doc(fbDb(), firestoreCollection(name), id));
  return snapshot.exists() ? { ...snapshot.data(), id: snapshot.id } : null;
}

export async function findFirestoreRow(name: string, fieldName: string, value: string) {
  const snapshot = await getDocs(
    query(collection(fbDb(), firestoreCollection(name)), where(fieldName, "==", value)),
  );
  const item = snapshot.docs[0];
  return item ? { ...item.data(), id: item.id } : null;
}

export async function createFirestoreRow(name: string, data: DocumentData, id?: string) {
  const target = collection(fbDb(), firestoreCollection(name));
  if (id) {
    const reference = doc(target, id);
    if ((await getDoc(reference)).exists()) throw new Error("Registro já existe.");
    await setDoc(reference, data);
    return id;
  }
  const created = await addDoc(target, data);
  return created.id;
}

export async function updateFirestoreRow(name: string, id: string, data: DocumentData) {
  await updateDoc(doc(fbDb(), firestoreCollection(name), id), data);
}

export async function deleteFirestoreRow(name: string, id: string) {
  await deleteDoc(doc(fbDb(), firestoreCollection(name), id));
}

export async function isFirestoreAdmin(uid: string): Promise<boolean> {
  if (!uid) return false;
  // Check the existing admin directory schema, where document IDs are generated
  // and the Firebase UID is stored in `idGoogle`.
  const snapshot = await getDoc(doc(fbDb(), "admins", uid));
  if (snapshot.data()?.["idGoogle"] === uid) return true;
  return Boolean(await findFirestoreRow("admins", "idGoogle", uid));
}
