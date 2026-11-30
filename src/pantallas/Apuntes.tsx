import { useEffect, useState } from 'react';
import type { Apunte } from '../content/tipos';
import { Boton } from '../componentes/ui';
import { useProgreso } from '../estado/Progreso';
import { alCambiarHabla, callar, hablar, lecturaDisponible } from '../lib/voz';
import { enviarAGemini, partesApunte, preguntaParaGemini, type ResultadoGemini } from '../lib/gemini';

const AVISOS_GEMINI: Record<ResultadoGemini, string> = {
  compartido: 'Listo: elige la app de Gemini para conversar sobre este tema.',
  copiado: 'Copié la pregunta y abrí Gemini: pégala en el chat (mantén presionado y «Pegar», o Ctrl+V).',
  abierto: 'Abrí Gemini. No pude copiar la pregunta: cópiala tú desde el apunte.',
  cancelado: '',
};

interface Lectura {
  tema: number;
  parte: number;
  todos: boolean;
  pausada: boolean;
}

/**
 * Apuntes de un nivel: índice de temas y, para cada uno, ideas clave, un ejemplo y la fuente.
 * Cada tema se puede escuchar en voz alta o llevar a Gemini para profundizar.
 */
export function Apuntes({
  titulo,
  apuntes,
  onVolver,
  onComenzar,
  enVentana = false,
}: {
  titulo: string;
  apuntes: Apunte[];
  onVolver?: () => void;
  onComenzar?: () => void;
  /** Dentro de una ventana sobre un ejercicio: sin desplazar la página. */
  enVentana?: boolean;
}) {
  const { progreso } = useProgreso();
  const velocidad = progreso.preferencias.velocidadVoz;
  const [lectura, setLectura] = useState<Lectura | null>(null);
  const [aviso, setAviso] = useState<{ id: string; texto: string } | null>(null);
  const voz = lecturaDisponible();

  useEffect(() => {
    // Si algo externo calla la voz, la lectura queda en pausa (y se puede seguir).
    const quitar = alCambiarHabla((h) => !h && setLectura((l) => l && { ...l, pausada: true }));
    return () => {
      quitar();
      callar();
    };
  }, []);

  const ir = (id: string) => document.getElementById(`apunte-${id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });

  const leer = (tema: number, parte: number, todos: boolean) => {
    const a = apuntes[tema];
    if (!a) return setLectura(null);
    const partes = partesApunte(a);
    if (parte === 0 && todos) ir(a.id);
    hablar(partes[parte], velocidad, () => {
      if (parte + 1 < partes.length) leer(tema, parte + 1, todos);
      else if (todos) leer(tema + 1, 0, true);
      else setLectura(null);
    });
    setLectura({ tema, parte, todos, pausada: false });
  };

  const detener = () => {
    callar();
    setLectura(null);
  };

  // Al seguir, se repite desde el comienzo de la idea en que se pausó.
  const controles = lectura && (
    <span className="flex gap-2">
      <button
        onClick={() => (lectura.pausada ? leer(lectura.tema, lectura.parte, lectura.todos) : callar())}
        className="rounded-full border-2 border-sky-300 bg-sky-100 px-3 py-1.5 text-sm font-extrabold text-sky-900"
      >
        {lectura.pausada ? '▶️ Seguir' : '⏸️ Pausar'}
      </button>
      <button onClick={detener} className="rounded-full border-2 border-slate-200 bg-white px-3 py-1.5 text-sm font-extrabold text-slate-700">
        ⏹️ Detener
      </button>
    </span>
  );

  const preguntar = async (a: Apunte) => {
    const r = await enviarAGemini(preguntaParaGemini(titulo, a));
    setAviso(r === 'cancelado' ? null : { id: a.id, texto: AVISOS_GEMINI[r] });
  };

  return (
    <div className="aparecer space-y-5">
      <div className="rounded-3xl bg-slate-800 p-5 text-white">
        <p className="text-sm font-extrabold uppercase text-amber-300">📖 Apuntes del nivel</p>
        <h2 className="text-2xl font-extrabold leading-tight">{titulo}</h2>
        <p className="mt-1 text-sm opacity-80">Escucha cada tema o pregúntale a Gemini para profundizar. Puedes volver a estos apuntes cuando quieras.</p>
        {voz && (
          <button
            onClick={() => (lectura ? detener() : leer(0, 0, true))}
            className="mt-3 rounded-full bg-white/15 px-4 py-2 text-sm font-extrabold hover:bg-white/25"
          >
            {lectura ? '⏹️ Detener la lectura' : '🔊 Escuchar todos los temas'}
          </button>
        )}
      </div>

      <nav aria-label="Índice de los apuntes" className="rounded-2xl border-2 border-slate-200 bg-white p-4">
        <p className="mb-2 text-xs font-extrabold uppercase tracking-wider text-slate-400">Índice</p>
        <ol className="space-y-1">
          {apuntes.map((a, i) => (
            <li key={a.id}>
              <button onClick={() => ir(a.id)} className="w-full rounded-lg px-2 py-1.5 text-left text-sm font-bold text-sky-700 hover:bg-sky-50">
                {i + 1}. {a.titulo}
              </button>
            </li>
          ))}
        </ol>
      </nav>

      {apuntes.map((a, i) => (
        <section
          key={a.id}
          id={`apunte-${a.id}`}
          className={`scroll-mt-20 rounded-2xl border-2 bg-white p-4 ${lectura?.tema === i ? 'border-sky-400 ring-4 ring-sky-100' : 'border-slate-200'}`}
        >
          <h3 className="mb-2 text-lg font-extrabold">
            {i + 1}. {a.titulo}
          </h3>
          <ul className="list-disc space-y-1.5 pl-5 text-[15px] leading-relaxed">
            {a.puntos.map((p, j) => (
              <li key={j}>{p}</li>
            ))}
          </ul>
          {a.ejemplo && (
            <p className="mt-3 rounded-xl bg-amber-50 p-3 text-sm leading-relaxed text-amber-950">
              <span className="font-extrabold">Ejemplo: </span>
              {a.ejemplo}
            </p>
          )}
          <p className="mt-3 text-xs font-bold text-slate-400">Fuente: {a.fuente}</p>

          <div className="mt-3 flex flex-wrap gap-2">
            {lectura?.tema === i && controles}
            {voz && lectura?.tema !== i && (
              <button
                onClick={() => leer(i, 0, false)}
                className="rounded-full border-2 border-sky-200 bg-sky-50 px-3 py-1.5 text-sm font-extrabold text-sky-800 hover:bg-sky-100"
              >
                🔊 Escuchar
              </button>
            )}
            <button
              onClick={() => preguntar(a)}
              className="rounded-full border-2 border-violet-200 bg-violet-50 px-3 py-1.5 text-sm font-extrabold text-violet-800 hover:bg-violet-100"
            >
              ✨ Preguntar a Gemini
            </button>
          </div>
          {aviso?.id === a.id && (
            <p role="status" className="mt-2 rounded-xl bg-violet-50 p-2 text-sm font-bold text-violet-900">
              {aviso.texto}
            </p>
          )}

          {!enVentana && (
            <button onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })} className="mt-3 block text-xs font-bold text-sky-600 hover:underline">
              ↑ Volver al índice
            </button>
          )}
        </section>
      ))}

      {(onComenzar || onVolver) && (
        <div className="grid gap-2 pb-6">
          {onComenzar && <Boton onClick={onComenzar}>Ya estudié: comenzar la trivia</Boton>}
          {onVolver && (
            <Boton variante="secundario" onClick={onVolver}>
              Volver a la presentación del nivel
            </Boton>
          )}
        </div>
      )}
    </div>
  );
}
