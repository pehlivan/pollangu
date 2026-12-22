/**
 * Çiçek avatarları. Hepsi logodaki 8 yapraklı gülen çiçek (pembe yapraklar, bal sarısı yüz, turkuaz sap)
 * üzerine kurulur; yaşa ve mesleğe göre aksesuar değişir. Çizimler `public/img/avatar/<id>.svg`
 * (`scripts/gorsel/yerlestir.py` üretir); `zemin` SVG'deki daire zeminiyle aynıdır.
 */

export type AvatarGrubu = "yas" | "meslek";
export type AvatarTanimi = { id: string; ad: string; grup: AvatarGrubu; aciklama: string; zemin: string };

export const AVATARLAR: readonly AvatarTanimi[] = [
  { id: "pollangu", ad: "Pollangu", grup: "yas", aciklama: "Bizim çiçeğimiz", zemin: "#FFE3EC" },
  { id: "tomurcuk", ad: "Tomurcuk", grup: "yas", aciklama: "Çocuk", zemin: "#FFF3C4" },
  { id: "filiz", ad: "Filiz", grup: "yas", aciklama: "Genç", zemin: "#D8F7F3" },
  { id: "bilge", ad: "Bilge Çiçek", grup: "yas", aciklama: "Büyüklerimiz", zemin: "#EFE6FF" },
  { id: "ogrenci", ad: "Öğrenci", grup: "meslek", aciklama: "Mezuniyet kepi", zemin: "#DDEBFF" },
  { id: "ogretmen", ad: "Öğretmen", grup: "meslek", aciklama: "Gözlük ve kitap", zemin: "#FFE9D6" },
  { id: "doktor", ad: "Doktor", grup: "meslek", aciklama: "Steteskop", zemin: "#D8F7F3" },
  { id: "asci", ad: "Aşçı", grup: "meslek", aciklama: "Şef şapkası", zemin: "#FFF3C4" },
  { id: "muhendis", ad: "Mühendis", grup: "meslek", aciklama: "Baret", zemin: "#FFEBD2" },
  { id: "yazilimci", ad: "Yazılımcı", grup: "meslek", aciklama: "Dizüstü", zemin: "#E3E9FF" },
  { id: "sanatci", ad: "Sanatçı", grup: "meslek", aciklama: "Bere ve fırça", zemin: "#FFE3EC" },
  { id: "muzisyen", ad: "Müzisyen", grup: "meslek", aciklama: "Kulaklık ve nota", zemin: "#EFE6FF" },
  { id: "sporcu", ad: "Sporcu", grup: "meslek", aciklama: "Bandana ve top", zemin: "#D8F7F3" },
  { id: "bahcivan", ad: "Bahçıvan", grup: "meslek", aciklama: "Hasır şapka", zemin: "#EAF7D9" },
  { id: "pilot", ad: "Pilot", grup: "meslek", aciklama: "Kaptan şapkası", zemin: "#DDEBFF" },
  { id: "astronot", ad: "Astronot", grup: "meslek", aciklama: "Uzay kaskı", zemin: "#3B3F78" },
];

export const VARSAYILAN_AVATAR = "pollangu";
const IDLER = new Set(AVATARLAR.map((a) => a.id));
export const avatarGecerliMi = (id: unknown): id is string => typeof id === "string" && IDLER.has(id);
export const avatarBul = (id: unknown): AvatarTanimi => AVATARLAR.find((a) => a.id === id) ?? AVATARLAR[0]!;

/**
 * Avatar seçilmemişse profildeki yaş ve meslekten öneri: meslek adı tanınırsa o meslek,
 * yoksa yaşa göre (≤12 Tomurcuk, ≤22 Filiz, ≥60 Bilge), hiçbiri yoksa Pollangu.
 */
export function avatarOner(profil?: { a?: string; j?: string } | null): string {
  const j = (profil?.j ?? "").toLocaleLowerCase("tr");
  const MESLEK: [RegExp, string][] = [
    [/öğrenci|ogrenci|talebe/, "ogrenci"],
    [/öğretmen|ogretmen|hoca|eğitmen|akademisyen/, "ogretmen"],
    [/doktor|hekim|hemşire|hemsire|eczacı|diş|sağlık/, "doktor"],
    [/aşçı|asci|şef|sef|chef/, "asci"],
    [/mühendis|muhendis|teknisyen|mimar/, "muhendis"],
    [/yazılım|yazilim|developer|programcı|bilgisayar/, "yazilimci"],
    [/sanat|ressam|tasarım|tasarim|grafik/, "sanatci"],
    [/müzis|muzis|şarkı|sarki|piyan|gitar/, "muzisyen"],
    [/sporcu|antrenör|futbol|basketbol|koç/, "sporcu"],
    [/çiftçi|ciftci|bahçıvan|bahcivan|tarım|ziraat/, "bahcivan"],
    [/pilot|kaptan|hostes/, "pilot"],
    [/astronot|bilim|fizik|araştırmacı/, "astronot"],
  ];
  for (const [k, id] of MESLEK) if (k.test(j)) return id;
  const yas = Number(profil?.a);
  if (Number.isFinite(yas) && yas > 0) {
    if (yas <= 12) return "tomurcuk";
    if (yas <= 22) return "filiz";
    if (yas >= 60) return "bilge";
  }
  return VARSAYILAN_AVATAR;
}
