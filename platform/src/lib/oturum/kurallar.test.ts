import { describe, expect, it } from "vitest";
import {
  cerezSecenekleri,
  epostaDogrulanmisMi,
  epostaListesi,
  OTURUM_SURESI_MS,
  rolOku,
  tazeGirisMi,
  yetkiliMi,
} from "./kurallar";
import { adminAyariOku, istemciAyariOku, VARSAYILAN_ISTEMCI_AYARI } from "@/lib/firebase/ayarlar";

describe("oturum kuralları", () => {
  it("şifreyle girişte e-posta doğrulaması ister", () => {
    expect(epostaDogrulanmisMi({ firebase: { sign_in_provider: "password" }, email_verified: false })).toBe(false);
    expect(epostaDogrulanmisMi({ firebase: { sign_in_provider: "password" } })).toBe(false);
    expect(epostaDogrulanmisMi({ firebase: { sign_in_provider: "password" }, email_verified: true })).toBe(true);
    expect(epostaDogrulanmisMi({ firebase: { sign_in_provider: "google.com" }, email_verified: true })).toBe(true);
  });

  it("rolü yalnızca bilinen değerlerden okur", () => {
    expect(rolOku({ rol: "admin" })).toBe("admin");
    expect(rolOku({ rol: "editor" })).toBe("editor");
    expect(rolOku({ rol: "Admin" })).toBeNull();
    expect(rolOku({ admin: true })).toBeNull();
    expect(rolOku({})).toBeNull();
  });

  it("doğrulanmış e-postası listede olanı admin sayar", () => {
    const liste = epostaListesi(" Ali@Ornek.com , ,veli@ornek.com");
    expect(liste).toEqual(["ali@ornek.com", "veli@ornek.com"]);
    expect(rolOku({ email: "ALI@ornek.com", email_verified: true }, liste)).toBe("admin");
    expect(rolOku({ email: "ali@ornek.com", email_verified: false }, liste)).toBeNull();
    expect(rolOku({ email: "ali@ornek.com" }, liste)).toBeNull();
    expect(rolOku({ email: "baska@ornek.com", email_verified: true }, liste)).toBeNull();
    expect(rolOku({ email: "ali@ornek.com", email_verified: true, rol: "editor" }, liste)).toBe("editor");
    expect(epostaListesi(undefined)).toEqual([]);
  });

  it("admin her yetkiyi taşır, editör yalnızca editörlüğü", () => {
    expect(yetkiliMi("admin", "editor")).toBe(true);
    expect(yetkiliMi("editor", "editor")).toBe(true);
    expect(yetkiliMi("editor", "admin")).toBe(false);
    expect(yetkiliMi(null, "editor")).toBe(false);
  });

  it("yalnızca son 5 dakikadaki girişi taze sayar", () => {
    const simdi = 1_000_000_000;
    expect(tazeGirisMi(simdi / 1000 - 60, simdi)).toBe(true);
    expect(tazeGirisMi(simdi / 1000 - 301, simdi)).toBe(false);
  });

  it("çerez httpOnly, lax ve en fazla 14 gün", () => {
    expect(cerezSecenekleri(true)).toMatchObject({ httpOnly: true, secure: true, sameSite: "lax", path: "/" });
    expect(cerezSecenekleri(false).secure).toBe(false);
    expect(OTURUM_SURESI_MS).toBeLessThanOrEqual(14 * 24 * 3600 * 1000);
  });
});

describe("firebase ayarları", () => {
  it("istemci ayarı env yoksa projenin herkese açık ayarına düşer", () => {
    expect(istemciAyariOku({})).toEqual(VARSAYILAN_ISTEMCI_AYARI);
    expect(istemciAyariOku({ NEXT_PUBLIC_FIREBASE_PROJECT_ID: " baska " }).projectId).toBe("baska");
  });

  it("admin ayarı eksikse null, tamsa satır sonlarını çözer", () => {
    expect(adminAyariOku({ FIREBASE_PROJECT_ID: "p", FIREBASE_CLIENT_EMAIL: "e" })).toBeNull();
    const a = adminAyariOku({
      FIREBASE_PROJECT_ID: "p",
      FIREBASE_CLIENT_EMAIL: "e@p.iam.gserviceaccount.com",
      FIREBASE_PRIVATE_KEY: '"-----BEGIN PRIVATE KEY-----\\nABC\\n-----END PRIVATE KEY-----\\n"',
    });
    expect(a?.privateKey).toBe("-----BEGIN PRIVATE KEY-----\nABC\n-----END PRIVATE KEY-----\n");
  });
});
