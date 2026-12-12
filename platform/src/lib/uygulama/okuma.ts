/**
 * Sesli okumanın yaklaşık süresi (ms). Tarayıcı okumanın bittiğini bildirmezse
 * (bazı Safari/Android sürümleri `onend` göndermez) bir sonraki cümle en geç bu
 * süre sonunda başlar; böylece iki cümle asla üst üste binmez, akış da takılmaz.
 */
export function okumaSuresiMs(metin: string, hiz = 1): number {
  const harf = metin.trim().length;
  if (!harf) return 0;
  const h = hiz > 0 ? hiz : 1;
  // Ortalama İngilizce konuşma ≈ 14 harf/sn (hız 1); başlangıç gecikmesi için 400 ms pay.
  return Math.min(8000, Math.round(400 + ((harf / 14) * 1000) / h));
}
