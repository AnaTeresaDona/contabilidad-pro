import { useState } from 'react';
import { CONTENIDO, NIVELES } from '../content';
import { COLORES } from '../componentes/ui';
import { Apuntes } from './Apuntes';

/** La materia de todos los niveles, abierta siempre: elegir un nivel y leer o escuchar sus apuntes. */
export function Materia() {
  const [elegido, setElegido] = useState<string | null>(null);

  if (elegido) {
    const n = NIVELES.find((x) => x.id === elegido)!;
    return (
      <div className="space-y-4">
        <button onClick={() => setElegido(null)} className="text-sm font-extrabold text-sky-700 hover:underline">
          ← Todos los niveles
        </button>
        <Apuntes titulo={`Nivel ${n.numero} · ${n.titulo}`} apuntes={CONTENIDO[n.id].apuntes} />
        <button onClick={() => setElegido(null)} className="pb-6 text-sm font-extrabold text-sky-700 hover:underline">
          ← Volver a todos los niveles
        </button>
      </div>
    );
  }

  return (
    <div className="aparecer space-y-4">
      <div className="rounded-3xl bg-slate-800 p-5 text-white">
        <p className="text-sm font-extrabold uppercase text-amber-300">📖 Materia</p>
        <h2 className="text-2xl font-extrabold leading-tight">Los apuntes de todos los niveles</h2>
        <p className="mt-1 text-sm opacity-80">Léelos o escúchalos cuando quieras, aunque no hayas llegado a ese nivel. En cada tema puedes preguntarle a Gemini para profundizar.</p>
      </div>
      <ul className="grid gap-2">
        {NIVELES.map((n) => {
          const c = COLORES[n.color];
          return (
            <li key={n.id}>
              <button
                onClick={() => {
                  setElegido(n.id);
                  window.scrollTo(0, 0);
                }}
                className="flex w-full items-center gap-3 rounded-2xl border-2 border-slate-200 bg-white p-3 text-left hover:border-slate-300"
              >
                <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-sm font-extrabold text-white ${c.fondo}`}>{n.numero}</span>
                <span className="min-w-0">
                  <span className="block font-extrabold leading-tight">{n.titulo}</span>
                  <span className="block text-sm text-slate-500">{CONTENIDO[n.id].apuntes.length} temas · {n.tema}</span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
