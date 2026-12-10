import { readFileSync } from "node:fs";
import { afterAll, beforeAll, beforeEach, describe, it } from "vitest";
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  type RulesTestEnvironment,
} from "@firebase/rules-unit-testing";
import { deleteDoc, doc, getDoc, getDocs, collection, setDoc, setLogLevel } from "firebase/firestore";

let ortam: RulesTestEnvironment;

beforeAll(async () => {
  setLogLevel("error");
  ortam = await initializeTestEnvironment({
    projectId: "demo-pollangu",
    firestore: { rules: readFileSync("firestore.rules", "utf8") },
  });
});
afterAll(() => ortam?.cleanup());
beforeEach(async () => {
  await ortam.clearFirestore();
  await ortam.withSecurityRulesDisabled(async (c) => {
    await setDoc(doc(c.firestore(), "users/ayse"), { xp: 10, done: {} });
  });
});

const db = (uid?: string) => (uid ? ortam.authenticatedContext(uid) : ortam.unauthenticatedContext()).firestore();

describe("users/{uid}", () => {
  it("sahibi okur, yazar ve siler", async () => {
    await assertSucceeds(getDoc(doc(db("ayse"), "users/ayse")));
    await assertSucceeds(setDoc(doc(db("ayse"), "users/ayse"), { xp: 20, done: { a: 1 } }));
    await assertSucceeds(deleteDoc(doc(db("ayse"), "users/ayse")));
  });

  it("sahibi kendi belgesini ilk kez oluşturabilir", async () => {
    await assertSucceeds(setDoc(doc(db("mehmet"), "users/mehmet"), { xp: 0, done: {} }));
  });

  it("başka kullanıcı okuyamaz ve yazamaz", async () => {
    await assertFails(getDoc(doc(db("mehmet"), "users/ayse")));
    await assertFails(setDoc(doc(db("mehmet"), "users/ayse"), { xp: 9999 }));
    await assertFails(deleteDoc(doc(db("mehmet"), "users/ayse")));
  });

  it("girişsiz kullanıcı hiçbir şey yapamaz", async () => {
    await assertFails(getDoc(doc(db(), "users/ayse")));
    await assertFails(setDoc(doc(db(), "users/ayse"), { xp: 1 }));
  });

  it("kullanıcı listesi kimseye açık değil", async () => {
    await assertFails(getDocs(collection(db("ayse"), "users")));
  });
});

describe("diğer koleksiyonlar", () => {
  it("girişli kullanıcı için bile kapalı", async () => {
    await assertFails(getDoc(doc(db("ayse"), "icerik/tr-en")));
    await assertFails(setDoc(doc(db("ayse"), "icerik/tr-en"), { x: 1 }));
    await assertFails(setDoc(doc(db("ayse"), "users/ayse/gizli/x"), { x: 1 }));
  });
});
