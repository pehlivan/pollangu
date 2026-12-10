/**
 * Bir kullanıcıya admin/editör rolü verir ya da rolünü kaldırır (Firebase custom claim `rol`).
 * Servis hesabı değerleri .env.local içinde olmalıdır (repoya girmez):
 *
 *   npx tsx --env-file=.env.local scripts/rol-ata.ts kisi@ornek.com admin
 *   npx tsx --env-file=.env.local scripts/rol-ata.ts kisi@ornek.com yok
 *
 * Rol değişikliği kullanıcının bir sonraki girişinde geçerli olur.
 */
import { cert, initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { adminAyariOku } from "../src/lib/firebase/ayarlar";
import { ROLLER } from "../src/lib/oturum/kurallar";

const [eposta, rol] = process.argv.slice(2);
if (!eposta || !rol || (rol !== "yok" && !(ROLLER as readonly string[]).includes(rol))) {
  console.error(`Kullanım: rol-ata.ts <e-posta> <${ROLLER.join("|")}|yok>`);
  process.exit(1);
}
const ayar = adminAyariOku(process.env);
if (!ayar) {
  console.error("FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL ve FIREBASE_PRIVATE_KEY tanımlı değil (.env.local).");
  process.exit(1);
}

async function calistir(a: NonNullable<typeof ayar>) {
  const auth = getAuth(initializeApp({ credential: cert(a), projectId: a.projectId }));
  const kullanici = await auth.getUserByEmail(eposta);
  const talepler = { ...(kullanici.customClaims ?? {}) };
  if (rol === "yok") delete talepler.rol;
  else talepler.rol = rol;
  await auth.setCustomUserClaims(kullanici.uid, talepler);
  await auth.revokeRefreshTokens(kullanici.uid);
  console.log(`${eposta} (${kullanici.uid}) → rol: ${rol}. Yeniden giriş yapması gerekir.`);
}

calistir(ayar).catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
