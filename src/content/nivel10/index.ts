import apuntesJson from './apuntes.json';
import preguntas from './preguntas.json';
import situaciones from './situaciones.json';
import clasificaciones from './clasificaciones.json';
import { elegirVarios, type Rng } from '../../engine/azar';
import type { Ejercicio, Pregunta } from '../../engine/ejercicios';
import {
  calculoIVA,
  calculoPagare,
  calculoPrescripcion,
  calculoRepartoUtilidades,
  generarRevisionLegal,
  ordenJerarquiaTributaria,
  ordenPagareImpago,
} from '../../engine/legislacion';
import { armarClasificar } from '../nivel8';
import type { Apunte, ContenidoNivel, PasoPractica } from '../tipos';

const banco = situaciones as Pregunta[];

export const actosDeComercio = (rng: Rng) =>
  armarClasificar(
    rng,
    {
      titulo: '¿Acto de comercio, civil o mixto?',
      instruccion: 'Clasifica cada acto según el Código de Comercio.',
      opciones: [
        { id: 'comercial', etiqueta: 'Comercial' },
        { id: 'civil', etiqueta: 'Civil' },
        { id: 'mixto', etiqueta: 'Mixto' },
      ],
      tema: 'Actos de comercio',
      pista: 'Comercial para ambas partes: comprar para revender, operaciones de banco, pagarés, transporte. Civil: inmuebles, la propia cosecha, profesiones liberales, vender lo que se compró para usar. Mixto: comercial para una parte (la tienda) y civil para la otra (quien compra para su uso).',
    },
    clasificaciones.actos,
  );

export const tiposDeSociedad = (rng: Rng) =>
  armarClasificar(
    rng,
    {
      titulo: '¿Qué tipo de empresa es?',
      instruccion: 'Asocia cada característica con su tipo de sociedad o empresa.',
      opciones: [
        { id: 'colectiva', etiqueta: 'Colectiva' },
        { id: 'limitada', etiqueta: 'Limitada' },
        { id: 'sa', etiqueta: 'S.A.' },
        { id: 'spa', etiqueta: 'SpA' },
        { id: 'eirl', etiqueta: 'EIRL' },
      ],
      tema: 'Tipos de sociedades',
      pista: 'Colectiva: responsabilidad solidaria e ilimitada. Limitada: hasta el aporte, máximo 50 socios. S.A.: acciones y directorio, CMF si es abierta. SpA: puede tener un solo accionista. EIRL: un solo titular persona natural, no es sociedad.',
    },
    clasificaciones.sociedades,
  );

export const queImpuesto = (rng: Rng) =>
  armarClasificar(
    rng,
    {
      titulo: '¿Qué impuesto corresponde?',
      instruccion: 'Clasifica cada renta u operación según el impuesto que la grava.',
      opciones: [
        { id: 'primera', etiqueta: '1ª categoría' },
        { id: 'unico', etiqueta: 'Impuesto único' },
        { id: 'global', etiqueta: 'Global complem.' },
        { id: 'iva', etiqueta: 'IVA' },
      ],
      tema: 'Impuestos directos e indirectos',
      pista: 'Primera categoría: rentas de las empresas y del capital. Impuesto único: sueldos de trabajadores dependientes. Global complementario: impuesto anual de las personas (retiros, honorarios). IVA: ventas y servicios.',
    },
    clasificaciones.impuestos,
    6,
  );

const pasos: PasoPractica[] = [
  {
    id: 'basico',
    descripcion: 'El Código de Comercio, los actos de comercio y las sociedades.',
    generar: (rng: Rng): Ejercicio[] => {
      const [p1, p2] = elegirVarios(rng, banco, 2);
      return [
        { tipo: 'clasificarOpciones', datos: actosDeComercio(rng) },
        { tipo: 'pregunta', pregunta: p1 },
        { tipo: 'clasificarOpciones', datos: tiposDeSociedad(rng) },
        { tipo: 'calculo', datos: calculoRepartoUtilidades(rng) },
        { tipo: 'pregunta', pregunta: p2 },
      ];
    },
  },
  {
    id: 'intermedio',
    descripcion: 'Pagaré, letra de cambio, insolvencia y la potestad tributaria.',
    generar: (rng: Rng): Ejercicio[] => {
      const [p1, p2] = elegirVarios(rng, banco, 2);
      return [
        { tipo: 'ordenar', datos: ordenPagareImpago(rng) },
        { tipo: 'calculo', datos: calculoPagare(rng) },
        { tipo: 'pregunta', pregunta: p1 },
        { tipo: 'ordenar', datos: ordenJerarquiaTributaria(rng) },
        { tipo: 'pregunta', pregunta: p2 },
      ];
    },
  },
  {
    id: 'avanzado',
    descripcion: 'Código Tributario, IVA y Ley de la Renta.',
    generar: (rng: Rng): Ejercicio[] => {
      const [p] = elegirVarios(rng, banco, 1);
      return [
        { tipo: 'clasificarOpciones', datos: queImpuesto(rng) },
        { tipo: 'calculo', datos: calculoIVA(rng) },
        { tipo: 'calculo', datos: calculoPrescripcion(rng) },
        { tipo: 'pregunta', pregunta: p },
      ];
    },
  },
];

export const nivel10: ContenidoNivel = {
  apuntes: apuntesJson as Apunte[],
  intro: {
    personaje: 'Don Lucho',
    emoji: '👨‍🔧',
    texto:
      'Quiero formar una sociedad con mi hija, tengo un cliente que no me paga un pagaré, otro que entró en liquidación… ¡y ahora me llegó una citación del SII! Necesito a alguien que sepa de leyes comerciales y tributarias. ¿Me ayudas?',
  },
  preguntas: preguntas as Pregunta[],
  plantillas: [],
  pasos,
  generarJefe: (rng) => ({ tipo: 'decision', datos: generarRevisionLegal(rng) }),
  jefe: {
    nombre: 'La fiscalizadora del SII',
    emoji: '🕵️‍♀️',
    titulo: 'La revisión de la ferretería',
    texto:
      'Vengo a revisar el IVA del mes y una renta antigua. Y de paso me contaron que tienen cobros pendientes: muéstrenme que saben lo que dice la ley.',
    reintentable: true,
    avisoFallo: 'Puedes corregir y volver a presentar, pero ganas la mitad de XP.',
  },
  etiquetaDanio: 'Observación de la fiscalizadora',
  cierre:
    '¡La ferretería está en regla! Sabes qué sociedad elegir, cómo cobrar un pagaré a tiempo, qué hacer si un cliente entra en liquidación, y cómo declarar el IVA sin dejar flancos abiertos al SII. ⚖️',
};
