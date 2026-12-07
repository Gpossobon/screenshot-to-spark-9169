import { beforeEach, describe, expect, it, vi } from "vitest";

const { collection, doc, getDoc, getDocs, query, where } = vi.hoisted(() => ({
  collection: vi.fn((...parts: string[]) => parts),
  doc: vi.fn((...parts: string[]) => parts),
  getDoc: vi.fn(),
  getDocs: vi.fn(),
  query: vi.fn((...parts: unknown[]) => parts),
  where: vi.fn((...parts: string[]) => parts),
}));

vi.mock("firebase/firestore", () => ({
  addDoc: vi.fn(),
  collection,
  deleteDoc: vi.fn(),
  doc,
  getDoc,
  getDocs,
  query,
  setDoc: vi.fn(),
  updateDoc: vi.fn(),
  where,
}));

vi.mock("@/integrations/firebase/client", () => ({ fbDb: () => "test-db" }));

import { isFirestoreAdmin } from "./firestore-data";

describe("Firestore admin lookup", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("finds existing admin records by idGoogle when their document IDs are generated", async () => {
    const uid = "sEARbQ8kvqgSEKR5AtTrpq6ipcI3";
    getDoc.mockResolvedValue({ exists: () => false, data: () => undefined });
    getDocs.mockResolvedValue({
      docs: [{ id: "92cojDPga4SEFLGNhL7IuHmDRNo2", data: () => ({ idGoogle: uid }) }],
    });

    await expect(isFirestoreAdmin(uid)).resolves.toBe(true);
    expect(collection).toHaveBeenCalledWith("test-db", "admins");
    expect(where).toHaveBeenCalledWith("idGoogle", "==", uid);
  });

  it("does not treat another admin document's generated ID as an admin UID", async () => {
    const uid = "sEARbQ8kvqgSEKR5AtTrpq6ipcI3";
    getDoc.mockResolvedValue({ exists: () => true, data: () => ({ idGoogle: "another-uid" }) });
    getDocs.mockResolvedValue({ docs: [] });

    await expect(isFirestoreAdmin(uid)).resolves.toBe(false);
    expect(where).toHaveBeenCalledWith("idGoogle", "==", uid);
  });
});
