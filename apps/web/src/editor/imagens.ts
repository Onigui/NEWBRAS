/**
 * Imagens próprias do editor (17g): o escudo ou a camisa que a pessoa envia vira uma imagem pequena
 * (no máximo `lado` pixels no lado maior), em WebP, para caber no patch e no pacote.
 */
export async function reduzirImagem(arquivo: File, lado = 160): Promise<string> {
  if (!arquivo.type.startsWith("image/")) throw new Error("não é imagem");
  const bitmap = await createImageBitmap(arquivo);
  const escala = Math.min(1, lado / Math.max(bitmap.width, bitmap.height));
  const w = Math.max(1, Math.round(bitmap.width * escala));
  const h = Math.max(1, Math.round(bitmap.height * escala));
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("sem canvas");
  ctx.drawImage(bitmap, 0, 0, w, h);
  bitmap.close();
  // Navegador sem WebP devolve PNG, que também vale.
  for (const qualidade of [0.85, 0.7, 0.5]) {
    const url = canvas.toDataURL("image/webp", qualidade);
    if (url.length <= 190_000) return url;
  }
  throw new Error("imagem grande demais");
}
