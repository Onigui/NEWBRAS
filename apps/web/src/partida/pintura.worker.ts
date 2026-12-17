/// <reference lib="webworker" />
/**
 * Pinta as folhas de sprite fora da tela: baixa e decodifica as imagens uma vez, pinta com o
 * uniforme e devolve um `ImageBitmap`. Assim a partida não trava nem mostra o visual antigo
 * enquanto os jogadores ficam prontos.
 */
import { pintarPixels, type Uniforme } from "./pintura";

const imagens = new Map<string, Promise<ImageBitmap>>();
function imagem(url: string): Promise<ImageBitmap> {
  let p = imagens.get(url);
  if (!p) {
    p = fetch(url)
      .then((r) => r.blob())
      .then((b) => createImageBitmap(b));
    imagens.set(url, p);
  }
  return p;
}

function pixels(img: ImageBitmap): Uint8ClampedArray {
  const c = new OffscreenCanvas(img.width, img.height);
  const ctx = c.getContext("2d", { willReadFrequently: true })!;
  ctx.drawImage(img, 0, 0);
  return ctx.getImageData(0, 0, img.width, img.height).data;
}

interface Pedido {
  id: number;
  base?: string;
  mascara?: string;
  uniforme?: Uniforme;
  /** Só baixar e decodificar (para a primeira pintura sair mais rápido). */
  aquecer?: string[];
}

self.onmessage = async (e: MessageEvent<Pedido>) => {
  const { id, base, mascara, uniforme, aquecer } = e.data;
  try {
    if (aquecer) {
      await Promise.all(aquecer.map(imagem));
      return;
    }
    const [b, m] = await Promise.all([imagem(base!), imagem(mascara!)]);
    const c = new OffscreenCanvas(b.width, b.height);
    const ctx = c.getContext("2d")!;
    ctx.drawImage(b, 0, 0);
    const dados = ctx.getImageData(0, 0, b.width, b.height);
    pintarPixels(dados.data, pixels(m), uniforme!);
    ctx.putImageData(dados, 0, 0);
    const pronta = c.transferToImageBitmap();
    (self as unknown as Worker).postMessage({ id, imagem: pronta }, [pronta]);
  } catch {
    (self as unknown as Worker).postMessage({ id, erro: true });
  }
};
