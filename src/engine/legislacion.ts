import type { Rng } from './azar';
import { barajar, elegir, entero } from './azar';
import { formatoCLP, TASA_IVA } from './dinero';
import type { DatosDecision, EjercicioCalculo, PreguntaCalculo } from './calculos';
import type { Pregunta } from './ejercicios';
import type { EjercicioOrdenar } from './ordenar';

/**
 * Legislación Comercial y Tributaria (Nivel 10): Código de Comercio, sociedades,
 * pagaré y letra de cambio (Ley 18.092), insolvencia (Ley 20.720), Código Tributario,
 * IVA (DL 825) y Ley sobre Impuesto a la Renta.
 */

const clp = formatoCLP;
const mil = (rng: Rng, min: number, max: number) => entero(rng, min, max) * 1_000;
const exacto = (id: string, etiqueta: string, valor: number, formula: string): PreguntaCalculo => ({ id, etiqueta, valor: Math.round(valor), formula });
const pctIva = Math.round(TASA_IVA * 100);

// ───────────── IVA del mes ─────────────

export interface MesIva {
  ventasNetas: number;
  comprasNetas: number;
  comprasBoleta: number;
  remanente: number;
}

export function generarMesIva(rng: Rng): MesIva {
  const ventasNetas = mil(rng, 8_000, 30_000);
  return {
    ventasNetas,
    comprasNetas: Math.round((ventasNetas * entero(rng, 35, 60)) / 100 / 1000) * 1000,
    comprasBoleta: mil(rng, 100, 900),
    remanente: mil(rng, 0, 300),
  };
}

export function ivaDelMes(m: MesIva) {
  const debito = Math.round(m.ventasNetas * TASA_IVA);
  const credito = Math.round(m.comprasNetas * TASA_IVA);
  return { debito, credito, aPagar: debito - credito - m.remanente };
}

const datosIva = (m: MesIva) => [
  { etiqueta: 'Ventas netas del mes (facturas y boletas emitidas)', valor: clp(m.ventasNetas) },
  { etiqueta: 'Compras netas con factura (mercaderías del giro)', valor: clp(m.comprasNetas) },
  { etiqueta: 'Compras con boleta (total pagado)', valor: clp(m.comprasBoleta) },
  { etiqueta: 'Remanente de crédito fiscal del mes anterior', valor: clp(m.remanente) },
];

/** Débito, crédito e IVA a pagar en el Formulario 29. */
export function calculoIVA(rng: Rng): EjercicioCalculo {
  const m = generarMesIva(rng);
  const r = ivaDelMes(m);
  return {
    titulo: 'El IVA del mes (Formulario 29)',
    enunciado: `Calcula el IVA que la ferretería debe declarar y pagar este mes. Tasa: ${pctIva}%.`,
    datos: datosIva(m),
    preguntas: [
      exacto('deb', 'Débito fiscal', r.debito, `${clp(m.ventasNetas)} × ${pctIva}%`),
      exacto('cre', 'Crédito fiscal del mes', r.credito, `${clp(m.comprasNetas)} × ${pctIva}% (las compras con boleta no dan crédito)`),
      exacto('pag', 'IVA a pagar', r.aPagar, `${clp(r.debito)} − ${clp(r.credito)} − remanente ${clp(m.remanente)}`),
    ],
    pista: `Débito fiscal = IVA de las ventas. Crédito fiscal = IVA de las compras respaldadas con factura y relacionadas con el giro; una boleta no da derecho a crédito. IVA a pagar = débito − crédito del mes − remanente del mes anterior.`,
    fuente: 'DL 825 (Ley sobre Impuesto a las Ventas y Servicios), arts. 14, 20, 23 y 26',
  };
}

// ───────────── Reparto de utilidades en una limitada ─────────────

const REPARTOS = [
  [50, 30, 20],
  [40, 40, 20],
  [60, 25, 15],
  [45, 35, 20],
  [50, 25, 25],
  [70, 20, 10],
];

/** Reparto de la utilidad según los aportes y lo máximo que arriesga un socio. */
export function calculoRepartoUtilidades(rng: Rng): EjercicioCalculo {
  const pcts = elegir(rng, REPARTOS);
  const capital = entero(rng, 2, 9) * 10_000_000;
  const aportes = pcts.map((p) => (capital * p) / 100);
  const utilidad = entero(rng, 20, 90) * 1_000_000;
  const nombres = ['Don Lucho', 'Carmen', 'Rodrigo'];
  return {
    titulo: 'Reparto de utilidades en la limitada',
    enunciado: `Don Lucho, su hija Carmen y su sobrino Rodrigo formaron «Ferretería Los Aromos Limitada». La escritura no dice cómo repartir las utilidades. Este año la sociedad ganó ${clp(utilidad)}.`,
    datos: [
      ...nombres.map((n, i) => ({ etiqueta: `Aporte de ${n}`, valor: clp(aportes[i]) })),
      { etiqueta: 'Utilidad a repartir', valor: clp(utilidad) },
    ],
    preguntas: [
      ...nombres.map((n, i) =>
        exacto(`u${i}`, `Utilidad que le corresponde a ${n}`, (utilidad * pcts[i]) / 100, `${clp(utilidad)} × ${clp(aportes[i])} ÷ ${clp(capital)} = ${pcts[i]}%`),
      ),
      exacto('max', 'Lo máximo que puede perder Carmen si la sociedad no paga sus deudas', aportes[1], `En una limitada, cada socio responde solo hasta su aporte: ${clp(aportes[1])}`),
    ],
    pista: 'A falta de pacto, las utilidades se reparten a prorrata de los aportes: utilidad × aporte del socio ÷ capital total. En una sociedad de responsabilidad limitada, el socio arriesga solo lo que aportó; sus bienes personales quedan fuera.',
    fuente: 'Código Civil, art. 2069; Ley 3.918 sobre sociedades de responsabilidad limitada',
  };
}

// ───────────── Pagaré ─────────────

/** Monto de un pagaré con interés simple y el plazo para cobrarlo. */
export function calculoPagare(rng: Rng): EjercicioCalculo {
  const capital = mil(rng, 500, 5_000);
  const tasa = elegir(rng, [1, 1.2, 1.5, 1.8, 2]);
  const meses = entero(rng, 2, 9);
  const interes = Math.round((capital * tasa * meses) / 100);
  return {
    titulo: 'El pagaré del cliente',
    enunciado: `Un cliente compró materiales y firmó un pagaré a ${meses} meses por ${clp(capital)}, con interés simple de ${String(tasa).replace('.', ',')}% mensual. Llegó el vencimiento y no pagó.`,
    datos: [
      { etiqueta: 'Capital del pagaré', valor: clp(capital) },
      { etiqueta: 'Interés simple mensual', valor: `${String(tasa).replace('.', ',')}%` },
      { etiqueta: 'Plazo', valor: `${meses} meses` },
    ],
    preguntas: [
      exacto('int', 'Intereses al vencimiento', interes, `${clp(capital)} × ${String(tasa).replace('.', ',')}% × ${meses}`),
      exacto('tot', 'Monto a cobrar al vencimiento', capital + interes, `${clp(capital)} + ${clp(interes)}`),
      { ...exacto('pres', 'Meses que tiene Don Lucho para demandar, contados desde el vencimiento', 12, 'Las acciones del pagaré prescriben en un año desde el vencimiento'), unidad: 'numero' },
    ],
    pista: 'Interés simple: capital × tasa × tiempo. Las acciones contra los obligados al pago de una letra o un pagaré prescriben en un año contado desde el vencimiento: después ya no sirve como título ejecutivo.',
    fuente: 'Ley 18.092, arts. 98 y 107',
  };
}

// ───────────── Prescripción tributaria ─────────────

/** Hasta qué año puede revisar el SII una declaración de renta. */
export function calculoPrescripcion(rng: Rng): EjercicioCalculo {
  const at = entero(rng, 2021, 2026);
  return {
    titulo: '¿Hasta cuándo puede revisar el SII?',
    enunciado: `La ferretería debía declarar y pagar su impuesto a la renta del año tributario ${at} a más tardar el 30 de abril de ${at}. Calcula hasta qué año puede el SII revisar, liquidar y girar ese impuesto.`,
    datos: [
      { etiqueta: 'Vencimiento del plazo legal de pago', valor: `30 de abril de ${at}` },
      { etiqueta: 'Plazo general de prescripción', valor: '3 años' },
      { etiqueta: 'Plazo si no declaró o la declaración fue maliciosamente falsa', valor: '6 años' },
    ],
    preguntas: [
      { ...exacto('gen', 'Año hasta el que puede revisar si declaró correctamente', at + 3, `${at} + 3 años`), unidad: 'numero' },
      { ...exacto('ext', 'Año hasta el que puede revisar si no presentó la declaración', at + 6, `${at} + 6 años`), unidad: 'numero' },
    ],
    pista: 'Los plazos se cuentan desde que venció el plazo legal para pagar el impuesto. La regla general es 3 años; se amplía a 6 cuando el impuesto debía declararse y no se declaró, o la declaración fue maliciosamente falsa.',
    fuente: 'Código Tributario, art. 200',
  };
}

// ───────────── Ordenar ─────────────

const armarOrden = (rng: Rng, e: Omit<EjercicioOrdenar, 'mezcla'>): EjercicioOrdenar => {
  let mezcla = barajar(rng, e.items.map((i) => i.id));
  while (mezcla.every((id, i) => id === e.items[i].id)) mezcla = barajar(rng, mezcla);
  return { ...e, mezcla };
};

/** El camino de un pagaré que no se paga. */
export function ordenPagareImpago(rng: Rng): EjercicioOrdenar {
  return armarOrden(rng, {
    titulo: 'El camino de un pagaré impago',
    instruccion: 'Ordena lo que pasa con el pagaré, desde que se firma hasta que se cobra en tribunales.',
    items: [
      { id: 'sus', texto: 'El cliente suscribe (firma) el pagaré a favor de la ferretería', por: 'El suscriptor promete pagar una suma a una fecha.' },
      { id: 'end', texto: 'La ferretería lo endosa al banco para obtener dinero antes', por: 'El endoso transfiere el pagaré; el endosante queda como codeudor.' },
      { id: 'ven', texto: 'Llega la fecha de vencimiento', por: 'Desde aquí el pagaré es exigible.' },
      { id: 'pre', texto: 'Se presenta al cobro y el cliente no paga', por: 'Hay que pedir el pago al obligado.' },
      { id: 'pro', texto: 'Un notario levanta el protesto por falta de pago', por: 'El protesto deja constancia pública de que no se pagó.' },
      { id: 'dem', texto: 'Se presenta la demanda ejecutiva antes de un año desde el vencimiento', por: 'Pasado un año, las acciones prescriben.' },
    ],
    pista: 'Suscripción → endoso → vencimiento → presentación al cobro → protesto → demanda ejecutiva (dentro de un año).',
    fuente: 'Ley 18.092, arts. 17, 98 y 102 a 107',
    tema: 'Pagaré y protesto',
  });
}

/** Jerarquía de las normas tributarias. */
export function ordenJerarquiaTributaria(rng: Rng): EjercicioOrdenar {
  return armarOrden(rng, {
    titulo: 'La jerarquía de las normas tributarias',
    instruccion: 'Ordena de la norma de mayor rango a la de menor rango.',
    items: [
      { id: 'cpr', texto: 'Constitución Política (principio de legalidad e igualdad tributaria)', por: 'Fija los límites de la potestad tributaria.' },
      { id: 'ley', texto: 'Leyes: Código Tributario, Ley de la Renta y Ley del IVA', por: 'Solo por ley se crean, modifican o suprimen tributos.' },
      { id: 'reg', texto: 'Reglamentos y decretos del Presidente de la República', por: 'Ejecutan la ley; no pueden ir contra ella.' },
      { id: 'cir', texto: 'Circulares y resoluciones del SII', por: 'Interpretan y aplican la ley; obligan a los funcionarios del SII.' },
    ],
    pista: 'Constitución → ley → reglamento → circulares y resoluciones del SII. Un tributo no puede nacer de una circular: solo de una ley.',
    fuente: 'Constitución Política, arts. 19 N° 20, 63 y 65; Código Tributario, art. 6',
    tema: 'Potestad tributaria',
  });
}

// ───────────── Jefe: la fiscalizadora del SII ─────────────

const conOrden = (rng: Rng, id: string, pregunta: string, correcta: string, otras: string[], explicacion: string, fuente: string): Pregunta => {
  const opciones = barajar(rng, [correcta, ...otras]);
  return { id, pregunta, opciones, correcta: opciones.indexOf(correcta), explicacion, fuente };
};

export function generarRevisionLegal(rng: Rng): DatosDecision & { mes: MesIva; at: number } {
  const m = generarMesIva(rng);
  const r = ivaDelMes(m);
  const at = entero(rng, 2022, 2025);
  const calculo: EjercicioCalculo = {
    titulo: 'La revisión de la fiscalizadora',
    enunciado: `La fiscalizadora del SII revisa el Formulario 29 de la ferretería y una declaración de renta antigua. Tasa del IVA: ${pctIva}%. La renta del año tributario ${at} vencía el 30 de abril de ${at} y fue declarada correctamente.`,
    datos: datosIva(m),
    preguntas: [
      exacto('deb', 'Débito fiscal', r.debito, `${clp(m.ventasNetas)} × ${pctIva}%`),
      exacto('cre', 'Crédito fiscal del mes', r.credito, `${clp(m.comprasNetas)} × ${pctIva}%`),
      exacto('pag', 'IVA a pagar', r.aPagar, `${clp(r.debito)} − ${clp(r.credito)} − ${clp(m.remanente)}`),
      { ...exacto('pres', `Año hasta el que el SII puede revisar la renta del año tributario ${at}`, at + 3, `${at} + 3 años (declaró correctamente)`), unidad: 'numero' },
    ],
    pista: 'Las compras con boleta no dan crédito fiscal. Al IVA a pagar se le resta el remanente del mes anterior. Prescripción general: 3 años desde el vencimiento del plazo de pago.',
    fuente: 'DL 825, arts. 20 a 27; Código Tributario, art. 200',
  };
  const diagnostico = conOrden(
    rng,
    'leg-diagnostico',
    'Un cliente firmó un pagaré que venció hace 8 meses y no lo ha pagado. ¿Qué puede hacer Don Lucho?',
    'Protestarlo y demandarlo por la vía ejecutiva antes de que se cumpla un año desde el vencimiento.',
    [
      'Nada: una vez vencido, el pagaré pierde su valor y la deuda ya no se puede cobrar.',
      'Esperar con calma, porque las deudas comerciales recién prescriben a los cinco años.',
      'Pedirle al SII que cobre el pagaré al cliente junto con sus impuestos atrasados.',
    ],
    'Las acciones del pagaré prescriben en un año desde el vencimiento. Quedan 4 meses: hay que actuar ya.',
    'Ley 18.092, art. 98',
  );
  const decision = conOrden(
    rng,
    'leg-decision',
    'Otro cliente, una constructora que le debe facturas, fue sometida a un procedimiento de liquidación. ¿Qué debe hacer la ferretería para cobrar?',
    'Verificar su crédito en el procedimiento dentro del plazo y cobrar junto a los demás acreedores.',
    [
      'Seguir adelante con su propio juicio ejecutivo, sin importar que exista la liquidación.',
      'Ir a la bodega de la constructora y retirar los materiales que le vendió y no le pagó.',
      'Nada: al dictarse la liquidación, todas las deudas se extinguen automáticamente.',
    ],
    'Dictada la resolución de liquidación, los acreedores deben verificar sus créditos ante el tribunal; las ejecuciones individuales quedan suspendidas y se acumulan al procedimiento.',
    'Ley 20.720, procedimiento concursal de liquidación',
  );
  return {
    calculo,
    diagnostico,
    decision,
    partes: ['Parte 1 · El IVA y la prescripción', 'Parte 2 · El pagaré impago', 'Parte 3 · El cliente en liquidación'],
    boton: 'Entregar a la fiscalizadora',
    tema: 'Revisión legal y tributaria',
    mes: m,
    at,
  };
}
