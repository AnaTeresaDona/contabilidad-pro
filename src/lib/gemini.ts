import type { Apunte } from '../content/tipos';

/** Dirección de Gemini en la web (versión gratuita con cuenta de Google). */
export const URL_GEMINI = 'https://gemini.google.com/app';

/** Un apunte en partes cortas para leer en voz alta: permite pausar y seguir, y evita cortes en textos largos. */
export function partesApunte(a: Apunte): string[] {
  return [`${a.titulo}.`, ...a.puntos, ...(a.ejemplo ? [`Ejemplo: ${a.ejemplo}`] : [])];
}

/** Arma la pregunta para Gemini: el tema del juego más una petición para profundizar. */
export function preguntaParaGemini(nivel: string, a: Apunte): string {
  return [
    `Estoy estudiando contabilidad en Chile, en el tema «${nivel}». Este es mi apunte sobre «${a.titulo}»:`,
    '',
    ...a.puntos.map((p) => `- ${p}`),
    ...(a.ejemplo ? [`- Ejemplo: ${a.ejemplo}`] : []),
    `Fuente: ${a.fuente}`,
    '',
    'Explícamelo con palabras simples y con un ejemplo distinto, aplicado a una pyme chilena. Después hazme 3 preguntas cortas para comprobar si lo entendí y corrígeme cuando te responda. Si algo del apunte no está vigente o está incompleto, avísame.',
  ].join('\n');
}

export type ResultadoGemini = 'compartido' | 'copiado' | 'abierto' | 'cancelado';

const esCelular = () => typeof navigator !== 'undefined' && /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);

/**
 * Lleva la pregunta a Gemini sin claves ni costos:
 * en el celular la comparte (se elige la app de Gemini); en el computador la copia y abre Gemini.
 */
export async function enviarAGemini(texto: string): Promise<ResultadoGemini> {
  if (esCelular() && navigator.share) {
    try {
      await navigator.share({ text: texto });
      return 'compartido';
    } catch (e) {
      if (e instanceof DOMException && e.name === 'AbortError') return 'cancelado';
      // Si compartir falla por otra razón, se sigue con copiar y abrir.
    }
  }
  let copiado = false;
  try {
    await navigator.clipboard.writeText(texto);
    copiado = true;
  } catch {
    copiado = false;
  }
  window.open(URL_GEMINI, '_blank', 'noopener');
  return copiado ? 'copiado' : 'abierto';
}
