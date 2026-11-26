import type { Progreso } from '../engine/progreso';

export interface Logro {
  id: string;
  titulo: string;
  descripcion: string;
  emoji: string;
  /** Se otorga automáticamente cuando esta condición se cumple. */
  cumple: (p: Progreso) => boolean;
}

export const LOGROS: Logro[] = [
  { id: 'primer_asiento', emoji: '✍️', titulo: 'Primer asiento', descripcion: 'Registra tu primer asiento en el libro de la empresa.', cumple: (p) => p.libro.length > 0 },
  { id: 'combo_5', emoji: '⚡', titulo: 'En racha', descripcion: 'Logra 5 aciertos seguidos.', cumple: (p) => p.mejorCombo >= 5 },
  { id: 'racha_3', emoji: '🔥', titulo: 'Constancia', descripcion: 'Juega 3 días seguidos.', cumple: (p) => p.racha >= 3 },
  { id: 'nivel_1', emoji: '🧱', titulo: 'Cimientos firmes', descripcion: 'Completa el Nivel 1.', cumple: (p) => !!p.niveles.n1?.completado },
  { id: 'nivel_2', emoji: '📊', titulo: 'Mes cerrado', descripcion: 'Completa el Nivel 2 y cuadra tu primer Balance de 8 columnas.', cumple: (p) => !!p.niveles.n2?.completado },
  { id: 'nivel_3', emoji: '🏦', titulo: 'Informe aprobado', descripcion: 'Completa el Nivel 3 y presenta tus primeros estados financieros.', cumple: (p) => !!p.niveles.n3?.completado },
  { id: 'nivel_4a', emoji: '🔎', titulo: 'Auditoría sin observaciones', descripcion: 'Completa el Nivel 4A y registra tus ajustes de cierre bajo NIIF para las PYMES.', cumple: (p) => !!p.niveles.n4a?.completado },
  { id: 'nivel_4b', emoji: '📈', titulo: 'Sin sanciones', descripcion: 'Completa el Nivel 4B y supera la fiscalización de la CMF.', cumple: (p) => !!p.niveles.n4b?.completado },
  { id: 'nivel_5', emoji: '🧾', titulo: 'Declaración aceptada', descripcion: 'Completa el Nivel 5 y supera la Operación Renta.', cumple: (p) => !!p.niveles.n5?.completado },
  { id: 'nivel_6', emoji: '🎓', titulo: 'CFO', descripcion: 'Completa el Nivel 6 y resuelve la crisis de caja. ¡Terminaste la historia principal!', cumple: (p) => !!p.niveles.n6?.completado },
  { id: 'nivel_7', emoji: '💰', titulo: 'Experta en tasas', descripcion: 'Completa el Nivel 7 y elige el crédito más barato para el horno.', cumple: (p) => !!p.niveles.n7?.completado },
  { id: 'nivel_8', emoji: '🏅', titulo: 'Transición sin salvedades', descripcion: 'Completa el Nivel 8 y entrega el balance de apertura NIIF.', cumple: (p) => !!p.niveles.n8?.completado },
  { id: 'nivel_9', emoji: '🚀', titulo: 'Lista para 2027', descripcion: 'Completa el Nivel 9 y reexpresa el comparativo con la NIIF 18.', cumple: (p) => !!p.niveles.n9?.completado },
  { id: 'nivel_10', emoji: '⚖️', titulo: 'En regla', descripcion: 'Completa el Nivel 10 y aprueba la revisión de la fiscalizadora del SII.', cumple: (p) => !!p.niveles.n10?.completado },
  { id: 'jefe_perfecto', emoji: '🎯', titulo: 'Cuadré a la primera', descripcion: 'Vence a un jefe en el primer intento.', cumple: (p) => Object.values(p.niveles).some((n) => n.jefePerfecto) },
  { id: 'sin_pistas', emoji: '🧠', titulo: 'Sin ayuda', descripcion: 'Completa un nivel sin usar pistas.', cumple: (p) => Object.values(p.niveles).some((n) => n.sinPistas) },
  { id: 'repaso_5', emoji: '📚', titulo: 'Aprender del error', descripcion: 'Resuelve 5 preguntas en el mazo de Repaso.', cumple: (p) => p.repasoResueltas >= 5 },
  { id: 'tres_estrellas', emoji: '🌟', titulo: 'Perfeccionista', descripcion: 'Consigue 3 estrellas en un paso.', cumple: (p) => Object.values(p.niveles).some((n) => Object.values(n.pasos ?? {}).some((x) => x.estrellas === 3)) },
  { id: 'refuerzo', emoji: '🎯', titulo: 'Entrenamiento extra', descripcion: 'Practica tus debilidades al terminar un paso.', cumple: (p) => p.historial.some((r) => r.paso === 'refuerzo') },
  { id: 'una_hora', emoji: '⏳', titulo: 'Una hora de estudio', descripcion: 'Juega una hora en total.', cumple: (p) => p.tiempo.total >= 3600 },
  { id: 'xp_500', emoji: '⭐', titulo: 'Contador en formación', descripcion: 'Junta 500 XP.', cumple: (p) => p.xp >= 500 },
];
