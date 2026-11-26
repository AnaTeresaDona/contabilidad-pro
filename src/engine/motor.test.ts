import { describe, expect, it } from 'vitest';
import { crearRng } from './azar';
import { calcularIva, formatoCLP, leerMonto, leerMontoConSigno } from './dinero';
import { compararAsiento, cuadra } from './asientos';
import { evaluar, generarTransaccion } from './plantillas';
import { generarCuentaT, sumasT, validarCuentaT } from './cuentaT';
import { generarLibroConErrores } from './libroConErrores';
import { existeCuenta } from './cuentas';
import { infoError, tiposDeError } from './errores';
import { chispasPorAcierto, chispasPorPaso, danioPorErrores, estrellasPorPrecision, REGLAS, xpPorAcierto } from './recompensas';
import { armarRegistro, diagnosticar, fuenteCorta, temaDe, tendencia } from './estadisticas';
import { numeroDesdeTexto } from './numerosHablados';
import { ejercicioNuevo, guardarPartida, pasoCompletado, pasoDesbloqueado, registrarPaso, sumarTiempo } from './progreso';
import { PREMIOS, emojiTexto, premioActual, premiosDesbloqueados, siguientePremio } from '../content/premios';
import { calcular, numeroDeTexto } from '../componentes/Calculadora';
import { textoNumero } from '../lib/campos';
import { migrar, nivelDesbloqueado, progresoInicial, registrarActividad, actualizarNivel } from './progreso';
import { CONTENIDO, ORDEN_NIVELES } from '../content';
import {
  calculoAhorro,
  calculoCompuesto,
  calculoCuota,
  calculoDescuento,
  calculoDiasExactos,
  calculoDuplicar,
  calculoInteresSimple,
  calculoReajusteUF,
  calculoTasas,
  cuotaFija,
  diasEntre,
  efectivaAnual,
  generarCreditoHorno,
  interesSimple,
  montoCompuesto,
  nominalDesdeEfectiva,
  valorFuturoAnualidad,
} from './financiera';
import {
  AJUSTES_TRANSICION,
  calculoAjustesTransicion,
  calculoCostoActivo,
  calculoErrorNIC8,
  calculoMantenidoVenta,
  calculoMedicionPosterior,
  generarAperturaNIIF,
} from './niif';
import { ordenBalanceConCuentas, ordenEERR, ordenSeccionesBG, validarOrden } from './ordenar';
import { calculoMPM, calculoReexpresionNic1, calculoSubtotalesNiif18, generarTransicionNiif18, ordenEstadoNiif18, subtotales } from './niif18';
import { categoriasNiif18, flujosNic7 } from '../content/nivel9';
import { actosDeComercio, queImpuesto, tiposDeSociedad } from '../content/nivel10';
import { calculoIVA, calculoPagare, calculoPrescripcion, calculoRepartoUtilidades, generarRevisionLegal, ivaDelMes, ordenJerarquiaTributaria, ordenPagareImpago } from './legislacion';
import { armarSesion, resultadoSesion } from './conceptos';
import { CONCEPTOS } from '../content/conceptos';
import { NIVELES } from '../content';
import { registrarConceptos } from './progreso';
import { normaDelActivo, politicaEstimacionError, tiposDeAjuste } from '../content/nivel8';
import type { LineaAsiento } from './types';
import { celdas8, celdasResultado, columnaNatural, cuadraturas, generarMes, naturalezaNormal, sumarCeldas, validarBalance } from './balance8';
import { armarPractica, ejMayorizar, mesConActivoFijo } from './ejercicios';
import { calculoDepreciacion, calculoReexpresion, generarAjustesCierre } from './ajustes';
import { validarCalculo } from './calculos';
import { calculoF22, calculoRLI, generarOperacionRenta, TASA_PRIMERA_CATEGORIA, totalPorTipo, validarOperacionRenta } from './tributario';
import { PARTIDAS } from '../content/nivel5';
import { familiasDeRazones } from '../content/nivel6';
import {
  calculoActividad,
  calculoEndeudamiento,
  calculoFlujoOperacional,
  calculoLiquidez,
  calculoRentabilidad,
  calculoVerticalHorizontal,
  diasCobro,
  flujoOperacional,
  generarEmpresa,
  patrimonio,
  razonCorriente,
  totalActivos,
  totalPasivos,
} from './analisis';
import trib from '../config/tributario.json';
import { calculoArrendamiento, calculoDeterioro, calculoDividendoMinimo, calculoGananciaPorAccion, valorPresente } from './ifrs';
import { CUENTAS_BASICAS, ladoAumentoCuenta } from './cuentas';
import { construirBG, construirEERR, SECCIONES_BG, seccionDe, validarBG, validarEERR, type SeccionBG } from './estados';

const plantillasN1 = CONTENIDO.n1.plantillas;

describe('dinero', () => {
  it('formatea en pesos chilenos', () => {
    expect(formatoCLP(1234567)).toBe('$1.234.567');
    expect(formatoCLP(0)).toBe('$0');
    expect(formatoCLP(-5000)).toBe('-$5.000');
  });
  it('lee montos escritos por el usuario', () => {
    expect(leerMonto('$1.234.567')).toBe(1234567);
    expect(leerMonto('')).toBeNull();
  });
  it('calcula IVA 19% redondeado', () => {
    expect(calcularIva(100000)).toBe(19000);
    expect(calcularIva(12345)).toBe(2346);
  });
});

const todasLasPlantillas = [...new Map(Object.values(CONTENIDO).flatMap((c) => c.plantillas.map((p) => [p.id, p] as const))).values()];

describe('plantillas de todos los niveles', () => {
  it('todas usan cuentas que existen', () => {
    for (const p of todasLasPlantillas) for (const l of p.lineas) expect(existeCuenta(l.cuenta), `${p.id}: ${l.cuenta}`).toBe(true);
  });
  it('generan asientos cuadrados y con montos positivos en 300 semillas', () => {
    for (let s = 1; s <= 300; s++) {
      const rng = crearRng(s);
      for (const p of todasLasPlantillas) {
        const t = generarTransaccion(p, rng);
        expect(cuadra(t.asiento.lineas), `${p.id} semilla ${s}`).toBe(true);
        for (const l of t.asiento.lineas) expect(l.monto, `${p.id}`).toBeGreaterThan(0);
        expect(t.texto).not.toMatch(/\{\w+\}/);
      }
    }
  });
  it('evalúa sumas y restas', () => {
    expect(evaluar('total - contado', { total: 100, contado: 30 })).toBe(70);
  });
});

describe('compararAsiento', () => {
  const p = plantillasN1.find((x) => x.id === 'compra_merc_contado')!;
  const t = generarTransaccion(p, crearRng(7));
  const esperado = t.asiento.lineas;

  it('acepta la respuesta correcta en cualquier orden', () => {
    expect(compararAsiento(esperado, [...esperado].reverse(), t.valores).correcto).toBe(true);
  });
  it('detecta un lado invertido', () => {
    const r = compararAsiento(esperado, esperado.map((l) => (l.cuentaId === 'banco' ? { ...l, lado: 'debe' as const } : l)), t.valores);
    expect(r.errores.map((e) => e.tipo)).toEqual(expect.arrayContaining(['lado_invertido', 'descuadre']));
  });
  it('detecta IVA Débito usado en una compra', () => {
    const r = compararAsiento(esperado, esperado.map((l) => (l.cuentaId === 'iva_cf' ? { ...l, cuentaId: 'iva_df' } : l)), t.valores);
    expect(r.errores.map((e) => e.tipo)).toEqual(['cuenta_confundida']);
  });
  it('detecta el IVA olvidado (neto en vez de total)', () => {
    const resp: LineaAsiento[] = [
      { cuentaId: 'mercaderias', lado: 'debe', monto: t.valores.neto },
      { cuentaId: 'banco', lado: 'haber', monto: t.valores.neto },
    ];
    const tipos = compararAsiento(esperado, resp, t.valores).errores.map((e) => e.tipo);
    expect(tipos).toEqual(expect.arrayContaining(['falta_cuenta', 'iva_mal_aplicado']));
  });
  it('detecta una cuenta que sobra', () => {
    const r = compararAsiento(esperado, [...esperado, { cuentaId: 'publicidad', lado: 'debe', monto: 1000 }, { cuentaId: 'caja', lado: 'haber', monto: 1000 }], t.valores);
    expect(r.errores.filter((e) => e.tipo === 'cuenta_incorrecta')).toHaveLength(2);
  });
  it('rechaza un asiento vacío', () => {
    expect(compararAsiento(esperado, []).errores[0].tipo).toBe('asiento_vacio');
  });
});

describe('cuenta T', () => {
  it('el saldo generado coincide con los movimientos y nunca es negativo', () => {
    for (let s = 1; s <= 200; s++) {
      const ej = generarCuentaT(crearRng(s));
      const { debe, haber } = sumasT(ej.movimientos);
      expect(Math.abs(debe - haber)).toBe(ej.saldo);
      expect(ej.saldo).toBeGreaterThan(0);
      expect(debe > 0 && haber > 0).toBe(true);
      expect(validarCuentaT(ej, ej.saldo, ej.naturaleza).correcto).toBe(true);
    }
  });
  it('detecta saldo y naturaleza incorrectos', () => {
    const ej = generarCuentaT(crearRng(3));
    const otra = ej.naturaleza === 'deudor' ? 'acreedor' : 'deudor';
    expect(validarCuentaT(ej, ej.saldo + 1, otra).errores.map((e) => e.tipo)).toEqual(['saldo_incorrecto', 'naturaleza_saldo']);
  });
});

describe('libro con errores (jefe)', () => {
  it('tiene exactamente 2 asientos corruptos y estos difieren del correcto', () => {
    for (let s = 1; s <= 200; s++) {
      const libro = generarLibroConErrores(crearRng(s), plantillasN1);
      expect(libro).toHaveLength(5);
      const corruptos = libro.filter((e) => e.corrupto);
      expect(corruptos).toHaveLength(2);
      for (const e of corruptos) {
        expect(compararAsiento(e.trans.asiento.lineas, e.mostrado, e.trans.valores).correcto).toBe(false);
        expect(e.explicacion).toBeTruthy();
      }
    }
  });
});

describe('IVA incluido (boletas)', () => {
  it('separa neto e IVA desde el total', () => {
    const p = todasLasPlantillas.find((x) => x.id === 'boleta_ventas_dia')!;
    for (let s = 1; s <= 100; s++) {
      const v = generarTransaccion(p, crearRng(s)).valores;
      expect(v.neto + v.iva).toBe(v.total);
      expect(Math.abs(v.iva - calcularIva(v.neto))).toBeLessThanOrEqual(1);
    }
  });
});

describe('Balance de 8 columnas', () => {
  const plantillasN2 = CONTENIDO.n2.plantillas;

  it('genera meses coherentes y todas las parejas de columnas cuadran', () => {
    for (let s = 1; s <= 200; s++) {
      const { asientos, balance } = generarMes(crearRng(s), plantillasN2, 4);
      expect(asientos.length).toBe(7);
      const filas = balance.filas.map(celdas8);
      const totales = sumarCeldas([...filas, celdasResultado(balance.resultado)]);
      expect(cuadraturas(totales), `semilla ${s}`).toEqual([true, true, true, true]);
      for (const f of balance.filas) expect(f.naturaleza).toBe(naturalezaNormal(f.cuentaId));
    }
  });

  it('acepta la respuesta correcta y detecta errores de saldo, columna y resultado', () => {
    const { balance } = generarMes(crearRng(5), plantillasN2, 4);
    const correcta = balance.filas.map((f) => ({ cuentaId: f.cuentaId, saldo: f.saldo, naturaleza: f.naturaleza, destino: f.destino }));
    expect(validarBalance(balance, correcta, balance.resultado).correcto).toBe(true);

    const mala = correcta.map((r, i) => (i === 0 ? { ...r, saldo: r.saldo + 1, destino: 'resultados' as const } : r));
    const otro = { tipo: balance.resultado.tipo, monto: balance.resultado.monto + 1000 };
    expect(validarBalance(balance, mala, otro).errores.map((e) => e.tipo)).toEqual(['saldo_incorrecto', 'destino_balance', 'resultado_ejercicio']);
  });

  it('el capital va a la columna Pasivo y los gastos a Pérdidas', () => {
    expect(columnaNatural('capital')).toBe('pasivo');
    expect(columnaNatural('costo_ventas')).toBe('perdida');
    expect(columnaNatural('ventas')).toBe('ganancia');
    expect(columnaNatural('banco')).toBe('activo');
  });

  it('mayorizar elige una cuenta con movimientos en ambos lados', () => {
    for (let s = 1; s <= 100; s++) {
      const ej = ejMayorizar(crearRng(s), plantillasN2);
      if (ej.tipo !== 'mayorizar') throw new Error();
      const { debe, haber } = sumasT(ej.datos.datos.movimientos);
      expect(Math.abs(debe - haber)).toBe(ej.datos.datos.saldo);
    }
  });

  it('cada nivel genera su práctica y su jefe sin errores', () => {
    for (const c of Object.values(CONTENIDO))
      for (let s = 1; s <= 50; s++) {
        expect(c.pasos.map((p) => p.id)).toEqual(['basico', 'intermedio', 'avanzado']);
        for (const p of c.pasos) expect(p.generar(crearRng(s)).length).toBeGreaterThanOrEqual(3);
        expect(c.generarJefe(crearRng(s))).toBeTruthy();
      }
  });
});

describe('Estados financieros', () => {
  const plantillasN3 = CONTENIDO.n3.plantillas;

  it('el resultado del Estado de Resultados coincide con el del Balance de 8 columnas y el Balance General cuadra', () => {
    for (let s = 1; s <= 200; s++) {
      const { balance } = mesConActivoFijo(crearRng(s), plantillasN3, 4);
      const e = construirEERR(balance.filas);
      const signo = balance.resultado.tipo === 'utilidad' ? 1 : -1;
      expect(e.resultadoAntesImpuesto, `semilla ${s}`).toBe(signo * balance.resultado.monto);
      const bg = construirBG(balance.filas);
      expect(bg.totales.totalActivos, `semilla ${s}`).toBe(bg.totales.totalPasivoPatrimonio);
      expect(bg.secciones.activo_no_corriente.length).toBeGreaterThan(0);
    }
  });

  it('valida subtotales y secciones', () => {
    const { balance } = mesConActivoFijo(crearRng(9), plantillasN3, 4);
    const e = construirEERR(balance.filas);
    expect(validarEERR(e, { margenBruto: e.margenBruto, resultadoOperacional: e.resultadoOperacional, resultadoAntesImpuesto: e.resultadoAntesImpuesto }).correcto).toBe(true);
    expect(validarEERR(e, { margenBruto: e.margenBruto + 1, resultadoOperacional: null, resultadoAntesImpuesto: e.resultadoAntesImpuesto }).errores).toHaveLength(2);

    const bg = construirBG(balance.filas);
    const resp: Record<string, SeccionBG | null> = { resultado: 'patrimonio' };
    for (const s of SECCIONES_BG) for (const l of bg.secciones[s]) resp[l.cuentaId] = s;
    expect(validarBG(bg, resp).correcto).toBe(true);
    const fijo = bg.secciones.activo_no_corriente[0].cuentaId;
    expect(validarBG(bg, { ...resp, [fijo]: 'activo_corriente', resultado: 'pasivo_corriente' }).errores).toHaveLength(2);
  });

  it('clasifica secciones según tipo y grupo', () => {
    expect(seccionDe('maquinarias')).toBe('activo_no_corriente');
    expect(seccionDe('iva_cf')).toBe('activo_corriente');
    expect(seccionDe('prestamo_bancario')).toBe('pasivo_no_corriente');
    expect(seccionDe('capital')).toBe('patrimonio');
    expect(seccionDe('intereses')).toBe('resultados');
  });
});

describe('Ajustes de cierre (Nivel 4A)', () => {
  it('evalúa fórmulas con multiplicación, división y paréntesis', () => {
    expect(evaluar('(costo - residual) / (vida * 12)', { costo: 6_000_000, residual: 600_000, vida: 6 })).toBe(75_000);
    expect(evaluar('saldo * pct / 100', { saldo: 2_000_000, pct: 10 })).toBe(200_000);
    expect(() => evaluar('costo +', { costo: 1 })).toThrow();
  });

  it('muestra números y porcentajes sin signo peso', () => {
    const p = CONTENIDO.n4a.plantillas.find((x) => x.id === 'ajuste_deterioro_clientes')!;
    const t = generarTransaccion(p, crearRng(3));
    expect(t.texto).toMatch(new RegExp(`el ${t.valores.pct}% no se cobrará`));
  });

  it('las cuentas complementarias aumentan por el lado contrario de su tipo', () => {
    expect(ladoAumentoCuenta('dep_acumulada')).toBe('haber');
    expect(ladoAumentoCuenta('estimacion_incobrables')).toBe('haber');
    expect(CUENTAS_BASICAS.some((c) => c.avanzada)).toBe(false);
  });

  it('la depreciación calculada coincide con la fórmula y se valida', () => {
    for (let s = 1; s <= 100; s++) {
      const ej = calculoDepreciacion(crearRng(s));
      const resp = Object.fromEntries(ej.preguntas.map((p) => [p.id, p.valor]));
      expect(validarCalculo(ej, resp).correcto).toBe(true);
      expect(validarCalculo(ej, { ...resp, anual: resp.anual + 1 }).errores).toHaveLength(1);
      expect(resp.libro).toBeGreaterThan(0);
    }
  });

  it('la reexpresión mantiene Activo = Pasivo + Patrimonio después de ajustar', () => {
    for (let s = 1; s <= 100; s++) {
      const rng = crearRng(s);
      const ej = calculoReexpresion(rng, CONTENIDO.n3.plantillas);
      const v = Object.fromEntries(ej.preguntas.map((p) => [p.id, p.valor]));
      const dato = (txt: string) => leerMontoConSigno(ej.datos.find((d) => d.etiqueta.startsWith(txt))!.valor)!;
      const patrimonioSinResultado = dato('Total activos') - dato('Total pasivos') - dato('Resultado');
      expect(v.activos).toBe(v.pasivos + patrimonioSinResultado + v.resultado);
    }
  });

  it('el jefe calcula el resultado ajustado restando los gastos de los ajustes', () => {
    for (let s = 1; s <= 100; s++) {
      const d = generarAjustesCierre(crearRng(s), CONTENIDO.n3.plantillas, CONTENIDO.n4a.plantillas, 3);
      const gastos = d.ajustes.flatMap((t) => t.asiento.lineas).filter((l) => l.lado === 'debe').reduce((a, l) => a + l.monto, 0);
      expect(d.resultadoAjustado).toBe(d.resultadoPrevio - gastos);
    }
  });
});

describe('NIIF plenas y CMF (Nivel 4B)', () => {
  it('evalúa potencias y el valor presente de un arriendo', () => {
    expect(evaluar('2 ^ 3 ^ 2', {})).toBe(512);
    expect(evaluar('(1 + i) ^ (0 - n)', { i: 1, n: 2 })).toBe(0.25);
    expect(Math.round(valorPresente(1_000_000, 12, 0.01))).toBe(11_255_077);
  });

  it('los cálculos NIIF se validan con sus propias respuestas', () => {
    for (const gen of [calculoArrendamiento, calculoDeterioro, calculoGananciaPorAccion, calculoDividendoMinimo])
      for (let s = 1; s <= 60; s++) {
        const ej = gen(crearRng(s));
        const resp = Object.fromEntries(ej.preguntas.map((p) => [p.id, p.valor]));
        expect(validarCalculo(ej, resp).correcto, `${ej.titulo} semilla ${s}`).toBe(true);
      }
  });

  it('el pasivo inicial del arriendo es la cuota por el factor mostrado', () => {
    const ej = calculoArrendamiento(crearRng(4));
    const cuota = leerMonto(ej.datos[0].valor)!;
    const factor = Number(ej.datos[3].valor.replace(',', '.'));
    expect(ej.preguntas[0].valor).toBe(Math.round(cuota * factor));
  });

  it('el deterioro nunca es negativo y usa el mayor valor recuperable', () => {
    for (let s = 1; s <= 100; s++) {
      const ej = calculoDeterioro(crearRng(s));
      const [libro, vrcv, vu] = ej.datos.map((d) => leerMonto(d.valor)!);
      const recuperable = ej.preguntas[0].valor;
      expect(recuperable).toBe(Math.max(vrcv, vu));
      expect(ej.preguntas[1].valor).toBe(Math.max(0, libro - recuperable));
    }
  });

  it('la ganancia por acción acepta 2 decimales de tolerancia', () => {
    const ej = calculoGananciaPorAccion(crearRng(8));
    const gpa = ej.preguntas[1].valor;
    const base = { promedio: ej.preguntas[0].valor };
    expect(validarCalculo(ej, { ...base, gpa: gpa + 0.004 }).correcto).toBe(true);
    expect(validarCalculo(ej, { ...base, gpa: gpa + 0.02 }).correcto).toBe(false);
  });

  it('la fiscalización trae 3 infracciones y 3 situaciones correctas', () => {
    const banco = CONTENIDO.n4b;
    for (let s = 1; s <= 50; s++) {
      const ej = banco.generarJefe(crearRng(s));
      if (ej.tipo !== 'fiscalizacion') throw new Error('tipo inesperado');
      expect(ej.afirmaciones).toHaveLength(6);
      expect(ej.afirmaciones.filter((a) => a.infraccion)).toHaveLength(3);
    }
  });
});

describe('Tributación y Operación Renta (Nivel 5)', () => {
  const partidas = PARTIDAS;

  it('la RLI es el resultado más agregados menos deducciones, y el saldo descuenta los PPM', () => {
    for (let s = 1; s <= 100; s++) {
      const d = generarOperacionRenta(crearRng(s), partidas, { agregados: 3, deducciones: 2, sinAjuste: 1 });
      expect(d.partidas).toHaveLength(6);
      expect(d.rli).toBe(d.resultadoContable + totalPorTipo(d.partidas, 'agregado') - totalPorTipo(d.partidas, 'deduccion'));
      expect(d.rli).toBeGreaterThan(0);
      expect(d.impuesto).toBe(Math.round(d.rli * TASA_PRIMERA_CATEGORIA));
      expect(d.saldo).toBe(d.impuesto - d.ppm);
      const resp = Object.fromEntries(d.partidas.map((p) => [p.id, p.tipo]));
      expect(validarOperacionRenta(d, { clasificacion: resp, rli: d.rli, impuesto: d.impuesto, saldo: d.saldo }).correcto).toBe(true);
    }
  });

  it('detecta partidas mal clasificadas y cálculos errados', () => {
    const d = generarOperacionRenta(crearRng(2), partidas, { agregados: 3, deducciones: 2, sinAjuste: 1 });
    const resp = Object.fromEntries(d.partidas.map((p) => [p.id, p.tipo]));
    const agregado = d.partidas.find((p) => p.tipo === 'agregado')!;
    const r = validarOperacionRenta(d, { clasificacion: { ...resp, [agregado.id]: 'deduccion' }, rli: d.rli + 1, impuesto: d.impuesto, saldo: d.saldo });
    expect(r.errores.map((e) => e.tipo)).toEqual(['clasificacion_tributaria', 'calculo_incorrecto']);
  });

  it('los cálculos de RLI y F22 se validan con sus respuestas', () => {
    for (let s = 1; s <= 50; s++)
      for (const ej of [calculoRLI(crearRng(s), partidas), calculoF22(crearRng(s))]) {
        const resp = Object.fromEntries(ej.preguntas.map((p) => [p.id, p.valor]));
        expect(validarCalculo(ej, resp).correcto).toBe(true);
      }
  });

  it('las tasas escritas en las plantillas coinciden con la configuración tributaria', () => {
    const p = CONTENIDO.n5.plantillas;
    const impuesto = generarTransaccion(p.find((x) => x.id === 'provision_impuesto')!, crearRng(1)).valores;
    expect(impuesto.impuesto).toBe(Math.round(impuesto.rli * TASA_PRIMERA_CATEGORIA));
    const hon = generarTransaccion(p.find((x) => x.id === 'pago_honorarios')!, crearRng(1)).valores;
    expect(hon.retencion).toBe(Math.round(hon.bruto * trib.tasaRetencionHonorarios));
  });

  it('el impuesto a la renta se presenta después del resultado antes de impuesto', () => {
    const e = construirEERR([
      { cuentaId: 'ventas', debe: 0, haber: 1_000_000 },
      { cuentaId: 'impuesto_renta', debe: 270_000, haber: 0 },
    ]);
    expect(e.resultadoAntesImpuesto).toBe(1_000_000);
    expect(e.resultadoEjercicio).toBe(730_000);
    expect(e.gastosOperacionales).toHaveLength(0);
  });
});

describe('Análisis financiero (Nivel 6)', () => {
  it('las empresas generadas tienen balance cuadrado y utilidad positiva', () => {
    for (let s = 1; s <= 100; s++)
      for (const crisis of [false, true]) {
        const { anio1, anio2 } = generarEmpresa(crearRng(s), crisis);
        for (const a of [anio1, anio2]) {
          expect(totalActivos(a)).toBe(totalPasivos(a) + patrimonio(a));
          expect(a.utilidad).toBeGreaterThan(0);
        }
      }
  });

  it('la crisis tiene flujo operacional negativo, menos liquidez y cobro más lento', () => {
    for (let s = 1; s <= 100; s++) {
      const { anio1, anio2 } = generarEmpresa(crearRng(s), true);
      expect(flujoOperacional(anio1, anio2)).toBeLessThan(0);
      expect(razonCorriente(anio2)).toBeLessThan(razonCorriente(anio1));
      expect(diasCobro(anio2)).toBeGreaterThan(diasCobro(anio1) + 20);
      expect(anio2.utilidad).toBeGreaterThan(anio1.utilidad);
    }
  });

  it('todos los cálculos de análisis se validan con sus propias respuestas y toleran redondeos', () => {
    const generadores = [calculoLiquidez, calculoEndeudamiento, calculoRentabilidad, calculoActividad, calculoVerticalHorizontal, calculoFlujoOperacional];
    for (const gen of generadores)
      for (let s = 1; s <= 40; s++) {
        const ej = gen(crearRng(s));
        const resp = Object.fromEntries(ej.preguntas.map((p) => [p.id, p.valor]));
        expect(validarCalculo(ej, resp).correcto, `${ej.titulo} semilla ${s}`).toBe(true);
      }
    const act = calculoActividad(crearRng(3));
    const ok = Object.fromEntries(act.preguntas.map((p) => [p.id, p.valor]));
    expect(validarCalculo(act, { ...ok, dc: ok.dc + 1 }).correcto).toBe(true);
    expect(validarCalculo(act, { ...ok, dc: ok.dc + 3 }).correcto).toBe(false);
  });

  it('el jefe trae diagnóstico y decisión con la respuesta correcta entre las alternativas', () => {
    for (let s = 1; s <= 30; s++) {
      const ej = CONTENIDO.n6.generarJefe(crearRng(s));
      if (ej.tipo !== 'crisis') throw new Error('tipo inesperado');
      for (const p of [ej.datos.diagnostico, ej.datos.decision]) {
        expect(p.opciones).toHaveLength(4);
        expect(p.correcta).toBeGreaterThanOrEqual(0);
      }
      expect(ej.datos.calculo.preguntas.find((p) => p.id === 'flujo')!.valor).toBeLessThan(0);
    }
  });

  it('la clasificación por familias trae una razón de cada familia', () => {
    for (let s = 1; s <= 30; s++) {
      const ej = familiasDeRazones(crearRng(s));
      expect(ej.items).toHaveLength(6);
      expect(new Set(ej.items.map((i) => i.correcta)).size).toBe(4);
    }
  });
});

describe('contenido', () => {
  it('las preguntas están bien formadas y sin ids repetidos', () => {
    const ids = new Set<string>();
    for (const c of Object.values(CONTENIDO)) {
      expect(c.preguntas.length).toBeGreaterThanOrEqual(REGLAS.triviaPreguntas * 2);
      for (const q of c.preguntas) {
        expect(ids.has(q.id)).toBe(false);
        ids.add(q.id);
        expect(q.opciones).toHaveLength(4);
        expect(q.correcta).toBeGreaterThanOrEqual(0);
        expect(q.correcta).toBeLessThan(4);
        expect(q.explicacion && q.fuente).toBeTruthy();
      }
    }
  });
  it('cada nivel tiene apuntes con índice y fuente', () => {
    for (const c of Object.values(CONTENIDO)) {
      expect(c.apuntes.length).toBeGreaterThanOrEqual(4);
      const ids = new Set(c.apuntes.map((a) => a.id));
      expect(ids.size).toBe(c.apuntes.length);
      for (const a of c.apuntes) {
        expect(a.titulo && a.fuente).toBeTruthy();
        expect(a.puntos.length).toBeGreaterThan(0);
      }
    }
  });
  it('cada paso de práctica trae sus ejercicios sin preguntas repetidas', () => {
    for (const c of Object.values(CONTENIDO))
      for (const paso of c.pasos)
        for (let s = 1; s <= 10; s++) {
          const n = paso.generar(crearRng(s)).length;
          const ejs = armarPractica(paso.generar, crearRng(s), n);
          expect(ejs).toHaveLength(n);
          const ps = ejs.flatMap((e) => (e.tipo === 'pregunta' ? [e.pregunta.id] : []));
          expect(new Set(ps).size).toBe(ps.length);
        }
  });
  it('cada ejercicio de los pasos tiene un tema para las estadísticas', () => {
    for (const c of Object.values(CONTENIDO))
      for (const paso of c.pasos) for (const e of paso.generar(crearRng(3))) expect(temaDe(e).length).toBeGreaterThan(3);
  });
  it('cada tipo de error del motor existe en el catálogo', () => {
    const usados = ['descuadre', 'lado_invertido', 'cuenta_confundida', 'falta_cuenta', 'cuenta_incorrecta', 'monto_incorrecto', 'iva_mal_aplicado', 'asiento_vacio', 'clasificacion', 'saldo_incorrecto', 'naturaleza_saldo', 'error_no_detectado', 'falso_positivo', 'trivia', 'destino_balance', 'resultado_ejercicio', 'seccion_balance', 'subtotal_eerr', 'calculo_incorrecto', 'clasificacion_tributaria', 'orden_presentacion'];
    for (const t of usados) expect(tiposDeError()).toContain(t);
    expect(infoError('descuadre').severidad).toBe('grave');
  });
});

describe('recompensas y progreso', () => {
  it('calcula XP con ayuda y combo', () => {
    expect(xpPorAcierto(1, false)).toBe(10);
    expect(xpPorAcierto(1, true)).toBe(5);
    expect(xpPorAcierto(3, false)).toBe(20);
  });
  it('el daño depende del error más grave', () => {
    expect(danioPorErrores([])).toBe(0);
    expect(danioPorErrores(['monto_incorrecto'])).toBe(5);
    expect(danioPorErrores(['monto_incorrecto', 'descuadre'])).toBe(15);
  });
  it('la racha sube con días seguidos y se reinicia si se salta un día', () => {
    let p = registrarActividad(progresoInicial(), '2026-11-08');
    p = registrarActividad(p, '2026-11-09');
    expect(p.racha).toBe(2);
    expect(registrarActividad(p, '2026-11-09').racha).toBe(2);
    expect(registrarActividad(p, '2026-11-12').racha).toBe(1);
  });
  it('migra datos dañados sin romperse', () => {
    expect(migrar(null).xp).toBe(0);
    expect(migrar({ xp: 'hola', hp: 500, repaso: [1, 'n1-q01'] })).toMatchObject({ xp: 0, hp: 100, repaso: ['n1-q01'] });
  });
  it('desbloquea niveles en orden', () => {
    const p = progresoInicial();
    expect(nivelDesbloqueado(p, ORDEN_NIVELES, 'n1')).toBe(true);
    expect(nivelDesbloqueado(p, ORDEN_NIVELES, 'n2')).toBe(false);
    expect(nivelDesbloqueado(actualizarNivel(p, 'n1', { completado: true }), ORDEN_NIVELES, 'n2')).toBe(true);
  });
});

describe('pasos, estadísticas y premios', () => {
  it('los pasos se abren en orden y respetan el progreso antiguo', () => {
    let p = progresoInicial();
    expect(pasoDesbloqueado(p, 'n1', 'conceptos')).toBe(true);
    expect(pasoDesbloqueado(p, 'n1', 'basico')).toBe(false);
    p = actualizarNivel(p, 'n1', { triviaAprobada: true });
    expect(pasoCompletado(p, 'n1', 'conceptos')).toBe(true);
    expect(pasoDesbloqueado(p, 'n1', 'basico')).toBe(true);
    expect(pasoDesbloqueado(p, 'n1', 'intermedio')).toBe(false);
    p = actualizarNivel(p, 'n2', { completado: true });
    expect(pasoDesbloqueado(p, 'n2', 'jefe')).toBe(true);
  });
  it('registrar un paso guarda la mejor marca y el historial', () => {
    const r1 = armarRegistro(
      'n1',
      'basico',
      [
        { tema: 'Debe y Haber', primerIntento: false, fallos: 2, errores: ['lado_invertido', 'lado_invertido'] },
        { tema: 'Clasificar cuentas', primerIntento: true, fallos: 0, errores: [] },
      ],
      95,
    );
    let p = registrarPaso(progresoInicial(), r1, estrellasPorPrecision(50), true);
    expect(p.niveles.n1.pasos?.basico).toEqual({ completado: true, estrellas: 1, mejorPrecision: 50, veces: 1 });
    const r2 = { ...r1, aciertosPrimera: 2, fallos: 0, fecha: '2026-11-14T10:00:00.000Z' };
    p = registrarPaso(p, r2, 3, true);
    expect(p.niveles.n1.pasos?.basico.estrellas).toBe(3);
    expect(p.niveles.n1.pasos?.basico.veces).toBe(2);
    expect(p.historial).toHaveLength(2);
    expect(pasoDesbloqueado(p, 'n1', 'intermedio')).toBe(true);
    expect(pasoDesbloqueado(p, 'n1', 'avanzado')).toBe(false);
  });
  it('el diagnóstico separa fortalezas y debilidades', () => {
    const r = armarRegistro(
      'n1',
      'basico',
      [
        { tema: 'Debe y Haber', primerIntento: false, fallos: 1, errores: ['lado_invertido'] },
        { tema: 'Debe y Haber', primerIntento: true, fallos: 0, errores: [] },
        { tema: 'Clasificar cuentas', primerIntento: true, fallos: 0, errores: [] },
      ],
      60,
    );
    const d = diagnosticar(r);
    expect(d.fortalezas).toEqual(['Clasificar cuentas']);
    expect(d.debilidades).toEqual(['Debe y Haber']);
    expect(d.erroresFrecuentes[0]).toEqual({ tipo: 'lado_invertido', veces: 1 });
  });
  it('la tendencia detecta si se cometen menos errores', () => {
    const r = (fallos: number) => armarRegistro('n1', 'basico', [{ tema: 'x', primerIntento: fallos === 0, fallos, errores: [] }], 10);
    expect(tendencia([r(3), r(3)]).veredicto).toBe('sin_datos');
    expect(tendencia([r(3), r(2), r(0), r(0)]).veredicto).toBe('mejorando');
    expect(tendencia([r(0), r(0), r(2), r(3)]).veredicto).toBe('empeorando');
    expect(tendencia([r(1), r(1), r(1), r(1)]).veredicto).toBe('igual');
  });
  it('la fuente corta agrupa preguntas por norma', () => {
    expect(fuenteCorta('DL 825, art. 23')).toBe('DL 825');
    expect(fuenteCorta('NIC 1, párrafo 66')).toBe('NIC 1');
    expect(fuenteCorta('LIR, art. 31 N°1')).toBe('LIR');
  });
  it('el tiempo se suma por día', () => {
    let p = sumarTiempo(progresoInicial(), 15, '2026-11-13');
    p = sumarTiempo(p, 30, '2026-11-13');
    p = sumarTiempo(p, 15, '2026-11-14');
    expect(p.tiempo).toEqual({ total: 60, porDia: { '2026-11-13': 45, '2026-11-14': 15 } });
  });
  it('las chispas son generosas y las estrellas dependen de la precisión', () => {
    expect(chispasPorAcierto(1, true)).toBe(25);
    expect(chispasPorAcierto(1, false)).toBe(15);
    expect(chispasPorAcierto(3, true)).toBe(30);
    expect(estrellasPorPrecision(100)).toBe(3);
    expect(estrellasPorPrecision(75)).toBe(2);
    expect(estrellasPorPrecision(40)).toBe(1);
    expect(chispasPorPaso(3)).toBe(150);
    const p = registrarActividad(progresoInicial(), '2026-11-13', 40);
    expect(p.chispas).toBe(40);
    expect(registrarActividad(p, '2026-11-13', 40).chispas).toBe(40);
  });
  it('el camino de premios sube de la papita a las estrellas', () => {
    expect(PREMIOS[0].id).toBe('papita');
    expect(PREMIOS[1].id).toBe('topo');
    expect(PREMIOS.map((p) => p.id)).toEqual(expect.arrayContaining(['sol', 'unicornio', 'estrella']));
    for (let i = 1; i < PREMIOS.length; i++) expect(PREMIOS[i].umbral).toBeGreaterThan(PREMIOS[i - 1].umbral);
    expect(premiosDesbloqueados(0)).toBe(1);
    expect(premioActual(59).id).toBe('papita');
    expect(premioActual(60).id).toBe('topo');
    expect(siguientePremio(60)?.id).toBe('lombriz');
    expect(siguientePremio(1e9)).toBeNull();
  });
  it('migrar completa los campos nuevos de un progreso antiguo', () => {
    const p = migrar({ version: 1, xp: 120, niveles: { n1: { triviaAprobada: true, completado: false } } });
    expect(p.chispas).toBe(0);
    expect(p.historial).toEqual([]);
    expect(p.tiempo).toEqual({ total: 0, porDia: {} });
    expect(p.preferencias).toEqual({ leerAuto: false, velocidadVoz: 1 });
    expect(pasoCompletado(p, 'n1', 'conceptos')).toBe(true);
  });
});

describe('voz y calculadora', () => {
  it('entiende números dichos en voz alta', () => {
    expect(numeroDesdeTexto('un millón doscientos cincuenta mil')).toBe(1_250_000);
    expect(numeroDesdeTexto('doscientos treinta y ocho mil')).toBe(238_000);
    expect(numeroDesdeTexto('1.250.000')).toBe(1_250_000);
    expect(numeroDesdeTexto('$1.250.000 pesos')).toBe(1_250_000);
    expect(numeroDesdeTexto('12 mil')).toBe(12_000);
    expect(numeroDesdeTexto('1,5 millones')).toBe(1_500_000);
    expect(numeroDesdeTexto('dos millones')).toBe(2_000_000);
    expect(numeroDesdeTexto('mil quinientos')).toBe(1500);
    expect(numeroDesdeTexto('cero coma setenta y cinco')).toBeCloseTo(0.75);
    expect(numeroDesdeTexto('uno coma cinco')).toBeCloseTo(1.5);
    expect(numeroDesdeTexto('cero coma cero cinco')).toBeCloseTo(0.05);
    expect(numeroDesdeTexto('0,8')).toBeCloseTo(0.8);
    expect(numeroDesdeTexto('menos trescientos mil')).toBe(-300_000);
    expect(numeroDesdeTexto('1 250 000')).toBe(1_250_000);
    expect(numeroDesdeTexto('comprobar')).toBeNull();
  });
  it('la calculadora entiende coma decimal, ×, ÷, % y miles con punto', () => {
    expect(calcular('100.000×1,19')).toBeCloseTo(119_000);
    expect(calcular('1.190.000÷1,19')).toBeCloseTo(1_000_000);
    expect(calcular('(2+3)×4')).toBe(20);
    expect(calcular('50%×200')).toBe(100);
    expect(calcular('10−4')).toBe(6);
    expect(calcular('3×')).toBeNull();
    expect(textoNumero(1234567.5)).toBe('1.234.567,5');
    expect(textoNumero(-2000)).toBe('-2.000');
    expect(textoNumero(0.333333)).toBe('0,3333');
  });
  it('reconoce los números tocados en la pantalla', () => {
    expect(numeroDeTexto('$1.250.000')).toBe('1.250.000');
    expect(numeroDeTexto('$ 1.250.000')).toBe('1.250.000');
    expect(numeroDeTexto('-$300.000')).toBe('(−300.000)');
    expect(numeroDeTexto('−300.000')).toBe('(−300.000)');
    expect(numeroDeTexto('19%')).toBe('19%');
    expect(numeroDeTexto('0,75')).toBe('0,75');
    expect(numeroDeTexto('Caja')).toBeNull();
    expect(numeroDeTexto('Saldo inicial $1.000')).toBeNull();
    expect(calcular('1.250.000+(−300.000)')).toBe(950_000);
  });
});

describe('retomar un paso después de cerrar la app', () => {
  it('todos los ejercicios se guardan y se recuperan idénticos', () => {
    for (const c of Object.values(CONTENIDO))
      for (let sem = 1; sem <= 5; sem++) {
        const ejs = [...c.pasos.flatMap((p) => p.generar(crearRng(sem))), c.generarJefe(crearRng(sem))];
        for (const e of ejs) expect(JSON.parse(JSON.stringify(e))).toEqual(e);
      }
  });
  it('la partida guardada sobrevive a guardar, cargar y migrar, y se borra al terminar', () => {
    const partida = {
      fase: 'jugando' as const,
      paso: 'basico',
      datos: { indice: 2 },
      actual: { ...ejercicioNuevo(), fallos: 1, errores: ['lado_invertido'] },
      segundos: 40,
      guardado: '2026-11-13T12:00:00.000Z',
    };
    const p = guardarPartida(progresoInicial(), 'n1', partida);
    const cargado = migrar(JSON.parse(JSON.stringify(p)));
    expect(cargado.partidas.n1).toEqual(partida);
    expect(guardarPartida(cargado, 'n1', null).partidas).toEqual({});
    expect(migrar({ partidas: { n1: { basura: true } } }).partidas).toEqual({});
  });
});

describe('Matemática financiera (Nivel 7)', () => {
  it('las fórmulas dan los resultados de los apuntes', () => {
    expect(Math.round(interesSimple(7_200_000, 0.15, 195 / 360))).toBe(585_000);
    expect(Math.round(montoCompuesto(1_000_000, 0.1, 2))).toBe(1_210_000);
    expect(efectivaAnual(0.12, 12)).toBeCloseTo(0.126825, 5);
    expect(nominalDesdeEfectiva(efectivaAnual(0.12, 12), 12)).toBeCloseTo(0.12, 10);
    expect(Math.round(cuotaFija(1_000_000, 0.01, 12))).toBe(88_849);
    expect(Math.round(valorFuturoAnualidad(100_000, 0.01, 12))).toBe(1_268_250);
    expect(diasEntre(new Date(Date.UTC(2024, 3, 5)), new Date(Date.UTC(2024, 9, 17)))).toBe(195);
    // Pruebas del curso: 4.000.000 al 25% nominal, 2 años, semestral y trimestral.
    expect(montoCompuesto(4_000_000, 0.25 / 2, 4)).toBeCloseTo(6_407_226.56, 1);
    expect(montoCompuesto(4_000_000, 0.25 / 4, 8)).toBeCloseTo(6_496_680.38, 1);
    expect(nominalDesdeEfectiva(0.085, 3) * 100).toBeCloseTo(8.27, 2); // la alternativa de la prueba decía 8,2767%
  });

  it('todos los cálculos se validan con sus propias respuestas', () => {
    const generadores = [calculoInteresSimple, calculoReajusteUF, calculoDiasExactos, calculoDescuento, calculoCompuesto, calculoDuplicar, calculoTasas, calculoCuota, calculoAhorro];
    for (const gen of generadores)
      for (let s = 1; s <= 60; s++) {
        const ej = gen(crearRng(s));
        const resp = Object.fromEntries(ej.preguntas.map((p) => [p.id, p.valor]));
        expect(validarCalculo(ej, resp).correcto, `${ej.titulo} semilla ${s}`).toBe(true);
        for (const p of ej.preguntas) expect(Number.isFinite(p.valor) && p.valor > 0, `${ej.titulo} ${p.id}`).toBe(true);
      }
  });

  it('el descuento comercial siempre descuenta más que el racional', () => {
    for (let s = 1; s <= 40; s++) {
      const ej = calculoDescuento(crearRng(s));
      const v = Object.fromEntries(ej.preguntas.map((p) => [p.id, p.valor]));
      expect(v.vlr).toBeGreaterThan(v.vlc);
    }
  });

  it('la cuota cierra la tabla de amortización en cero', () => {
    for (const [p, i, n] of [[1_000_000, 0.01, 12], [5_000_000, 0.015, 36]]) {
      const r = cuotaFija(p, i, n);
      let saldo = p;
      for (let k = 0; k < n; k++) saldo -= r - saldo * i;
      expect(Math.abs(saldo)).toBeLessThan(0.01);
    }
  });

  it('el jefe recomienda el crédito con menor costo total', () => {
    for (let s = 1; s <= 60; s++) {
      const ej = CONTENIDO.n7.generarJefe(crearRng(s));
      if (ej.tipo !== 'decision') throw new Error('tipo inesperado');
      const d = ej.datos as ReturnType<typeof generarCreditoHorno>;
      const [a, b] = d.ofertas;
      const gana = a.total < b.total ? a : b;
      expect(d.decision.opciones[d.decision.correcta]).toContain(gana.banco);
      for (const p of [d.diagnostico, d.decision]) expect(p.opciones).toHaveLength(4);
      const resp = Object.fromEntries(d.calculo.preguntas.map((p) => [p.id, p.valor]));
      expect(validarCalculo(d.calculo, resp).correcto).toBe(true);
    }
  });

  it('es un ramo aparte: está abierto desde el inicio y no corta la historia principal', () => {
    expect(ORDEN_NIVELES).not.toContain('n7');
    expect(ORDEN_NIVELES).not.toContain('n8');
    expect(ORDEN_NIVELES.at(-1)).toBe('n6');
  });
});

describe('Adopción de NIIF (Nivel 8)', () => {
  it('todos los cálculos se validan con sus propias respuestas', () => {
    for (const gen of [calculoCostoActivo, calculoMedicionPosterior, calculoMantenidoVenta, calculoErrorNIC8, calculoAjustesTransicion])
      for (let s = 1; s <= 60; s++) {
        const ej = gen(crearRng(s));
        const resp = Object.fromEntries(ej.preguntas.map((p) => [p.id, p.valor]));
        expect(validarCalculo(ej, resp).correcto, `${ej.titulo} semilla ${s}`).toBe(true);
        for (const p of ej.preguntas) expect(Number.isInteger(p.valor), `${ej.titulo} ${p.id}`).toBe(true);
      }
  });

  it('el costo NIC 16 deja fuera el IVA, la capacitación, la mantención y la publicidad', () => {
    for (let s = 1; s <= 30; s++) {
      const ej = calculoCostoActivo(crearRng(s));
      const v = (e: string) => Number(ej.datos.find((d) => d.etiqueta.startsWith(e))?.valor.replace(/\D/g, '') ?? 0);
      const esperado = v('Precio') - v('Descuento') + v('Derechos') + v('Flete') + v('Instalación') + v('Pruebas');
      expect(ej.preguntas[0].valor).toBe(esperado);
    }
  });

  it('NIIF 5 mide al menor valor y la pérdida nunca es negativa', () => {
    for (let s = 1; s <= 60; s++) {
      const v = Object.fromEntries(calculoMantenidoVenta(crearRng(s)).preguntas.map((p) => [p.id, p.valor]));
      expect(v.medido).toBe(Math.min(v.libros, v.neto));
      expect(v.perdida).toBeGreaterThanOrEqual(0);
    }
  });

  it('el balance de apertura cuadra: patrimonio NIIF = PCGA + efecto de los ajustes', () => {
    for (let s = 1; s <= 60; s++) {
      const ej = CONTENIDO.n8.generarJefe(crearRng(s));
      if (ej.tipo !== 'decision') throw new Error('tipo inesperado');
      const d = ej.datos as ReturnType<typeof generarAperturaNIIF>;
      const v = Object.fromEntries(d.calculo.preguntas.map((p) => [p.id, p.valor]));
      expect(v.act - v.pas).toBe(v.niif);
      expect(v.pcga + v.efecto).toBe(v.niif);
      expect(d.balance.ajustes).toHaveLength(5);
      for (const p of [d.diagnostico, d.decision]) expect(p.opciones).toHaveLength(4);
    }
  });

  it('un arriendo NIIF 16 o una reclasificación no cambian el patrimonio', () => {
    for (const a of AJUSTES_TRANSICION.filter((x) => x.id === 'arriendo' || x.id === 'porcion')) expect(a.activo - a.pasivo).toBe(0);
  });

  it('las clasificaciones traen al menos una partida de cada categoría', () => {
    for (let s = 1; s <= 30; s++)
      for (const ej of [tiposDeAjuste(crearRng(s)), normaDelActivo(crearRng(s)), politicaEstimacionError(crearRng(s))]) {
        expect(ej.items).toHaveLength(6);
        expect(new Set(ej.items.map((i) => i.id)).size).toBe(6);
        for (const o of ej.opciones) expect(ej.items.some((i) => i.correcta === o.id)).toBe(true);
      }
  });
});

describe('ordenar los estados financieros (Nivel 3)', () => {
  it('el orden correcto se acepta, nunca viene ya ordenado y un cambio se detecta', () => {
    for (const gen of [ordenSeccionesBG, ordenEERR, ordenBalanceConCuentas])
      for (let s = 1; s <= 40; s++) {
        const ej = gen(crearRng(s));
        const bien = ej.items.map((i) => i.id);
        expect(validarOrden(ej, bien).correcto).toBe(true);
        expect(ej.mezcla).not.toEqual(bien);
        expect([...ej.mezcla].sort()).toEqual([...bien].sort());
        const mal = [...bien];
        [mal[0], mal[1]] = [mal[1], mal[0]];
        const r = validarOrden(ej, mal);
        expect(r.correcto).toBe(false);
        expect(r.errores).toHaveLength(2);
      }
  });

  it('el balance con cuentas pone primero la cuenta más líquida y una cuenta bajo cada sección', () => {
    for (let s = 1; s <= 40; s++) {
      const ej = ordenBalanceConCuentas(crearRng(s));
      expect(ej.items.filter((i) => i.encabezado).map((i) => i.texto)).toEqual(['Activo corriente', 'Activo no corriente', 'Pasivo corriente', 'Pasivo no corriente', 'Patrimonio']);
      expect(['caja', 'banco']).toContain(ej.items[1].id);
      expect(['clientes', 'documentos_por_cobrar', 'mercaderias']).toContain(ej.items[2].id);
      expect(new Set(ej.items.map((i) => i.id)).size).toBe(ej.items.length);
    }
  });

  it('el Nivel 3 incluye ejercicios de ordenar en sus tres pasos', () => {
    for (const paso of CONTENIDO.n3.pasos) expect(paso.generar(crearRng(1)).some((e) => e.tipo === 'ordenar')).toBe(true);
  });
});

describe('premios dibujados', () => {
  it('el topo se dibuja y en texto usa huellas; la margarita usa su emoji', () => {
    const m = PREMIOS.find((p) => p.id === 'margarita')!;
    expect(emojiTexto(m)).toBe('🌼');
    expect(emojiTexto(PREMIOS.find((p) => p.id === 'topo')!)).toBe('🐾');
  });
});

describe('De la NIC 1 a la NIIF 18 (Nivel 9)', () => {
  it('los cálculos se validan con sus propias respuestas', () => {
    for (const gen of [calculoSubtotalesNiif18, calculoReexpresionNic1, calculoMPM])
      for (let s = 1; s <= 60; s++) {
        const ej = gen(crearRng(s));
        const resp = Object.fromEntries(ej.preguntas.map((p) => [p.id, p.valor]));
        expect(validarCalculo(ej, resp).correcto, `${ej.titulo} ${s}`).toBe(true);
      }
  });

  it('los subtotales se encadenan y el resultado antes de impuestos es positivo', () => {
    for (let s = 1; s <= 60; s++) {
      const ej = CONTENIDO.n9.generarJefe(crearRng(s));
      if (ej.tipo !== 'decision') throw new Error('tipo inesperado');
      const d = ej.datos as ReturnType<typeof generarTransicionNiif18>;
      const st = subtotales(d.resultado);
      expect(st.antesFinanciacion).toBe(st.operacion + d.resultado.asociadas + d.resultado.interesesGanados);
      expect(st.antesImpuestos).toBeGreaterThan(0);
      const v = Object.fromEntries(d.calculo.preguntas.map((p) => [p.id, p.valor]));
      expect(v.dif).toBeLessThan(0);
      expect(validarCalculo(d.calculo, v).correcto).toBe(true);
    }
  });

  it('la reexpresión desde la NIC 1 siempre baja el resultado de operación', () => {
    for (let s = 1; s <= 40; s++) {
      const v = Object.fromEntries(calculoReexpresionNic1(crearRng(s)).preguntas.map((p) => [p.id, p.valor]));
      expect(v.dif).toBeLessThan(0);
    }
  });

  it('las clasificaciones traen todas las categorías y el orden NIIF 18 se valida', () => {
    for (let s = 1; s <= 30; s++) {
      for (const ej of [categoriasNiif18(crearRng(s)), flujosNic7(crearRng(s))])
        for (const o of ej.opciones) expect(ej.items.some((i) => i.correcta === o.id)).toBe(true);
      const o = ordenEstadoNiif18(crearRng(s));
      expect(validarOrden(o, o.items.map((i) => i.id)).correcto).toBe(true);
    }
  });
});

describe('Legislación Comercial y Tributaria (Nivel 10)', () => {
  it('los cálculos se validan con sus propias respuestas', () => {
    for (const gen of [calculoIVA, calculoPagare, calculoPrescripcion, calculoRepartoUtilidades])
      for (let s = 1; s <= 60; s++) {
        const ej = gen(crearRng(s));
        const resp = Object.fromEntries(ej.preguntas.map((p) => [p.id, p.valor]));
        expect(validarCalculo(ej, resp).correcto, `${ej.titulo} ${s}`).toBe(true);
      }
  });

  it('el reparto de utilidades suma la utilidad completa y el IVA a pagar es positivo', () => {
    for (let s = 1; s <= 60; s++) {
      const ej = calculoRepartoUtilidades(crearRng(s));
      const v = Object.fromEntries(ej.preguntas.map((p) => [p.id, p.valor]));
      const utilidad = Number(ej.datos.at(-1)!.valor.replace(/\D/g, ''));
      expect(v.u0 + v.u1 + v.u2).toBe(utilidad);
      const j = CONTENIDO.n10.generarJefe(crearRng(s));
      if (j.tipo !== 'decision') throw new Error('tipo inesperado');
      const d = j.datos as ReturnType<typeof generarRevisionLegal>;
      expect(ivaDelMes(d.mes).aPagar).toBeGreaterThan(0);
      const r = Object.fromEntries(d.calculo.preguntas.map((p) => [p.id, p.valor]));
      expect(validarCalculo(d.calculo, r).correcto).toBe(true);
      expect(r.pres).toBe(d.at + 3);
    }
  });

  it('el pagaré prescribe en 12 meses y la renta en 3 o 6 años', () => {
    const p = Object.fromEntries(calculoPagare(crearRng(5)).preguntas.map((q) => [q.id, q.valor]));
    expect(p.pres).toBe(12);
    const r = Object.fromEntries(calculoPrescripcion(crearRng(5)).preguntas.map((q) => [q.id, q.valor]));
    expect(r.ext - r.gen).toBe(3);
  });

  it('las clasificaciones traen todas las opciones y los órdenes se validan', () => {
    for (let s = 1; s <= 30; s++) {
      for (const ej of [actosDeComercio(crearRng(s)), tiposDeSociedad(crearRng(s)), queImpuesto(crearRng(s))])
        for (const o of ej.opciones) expect(ej.items.some((i) => i.correcta === o.id)).toBe(true);
      for (const o of [ordenPagareImpago(crearRng(s)), ordenJerarquiaTributaria(crearRng(s))])
        expect(validarOrden(o, o.items.map((i) => i.id)).correcto).toBe(true);
    }
  });

  it('es un ramo aparte abierto desde el inicio', () => {
    expect(NIVELES.find((n) => n.id === 'n10')?.libre).toBe(true);
    expect(ORDEN_NIVELES).not.toContain('n10');
  });
});

describe('repaso de conceptos', () => {
  it('cada nivel tiene preguntas con una completa, dos incompletas y dos incorrectas, sin ids repetidos', () => {
    const ids = new Set<string>();
    for (const n of NIVELES) {
      const banco = CONCEPTOS[n.id];
      expect(banco?.length, n.id).toBeGreaterThanOrEqual(10);
      for (const p of banco) {
        expect(ids.has(p.id), p.id).toBe(false);
        ids.add(p.id);
        expect(p.incompletas).toHaveLength(2);
        expect(p.incorrectas).toHaveLength(2);
        for (const i of p.incompletas) expect(i.falta.length).toBeGreaterThan(5);
        const textos = [p.completa, ...p.incompletas.map((i) => i.texto), ...p.incorrectas];
        expect(new Set(textos).size, p.id).toBe(5);
        expect(p.explicacion && p.fuente).toBeTruthy();
      }
    }
  });

  it('el largo de las alternativas no delata la respuesta completa', () => {
    const preguntas = Object.values(CONCEPTOS).flat();
    let laMasLarga = 0;
    const posiciones = [0, 0, 0, 0, 0];
    for (const p of preguntas) {
      const otras = [...p.incompletas.map((i) => i.texto), ...p.incorrectas].map((t) => t.length);
      const c = p.completa.length;
      // Nunca mucho más larga que la alternativa más larga.
      expect(c / Math.max(...otras), p.id).toBeLessThanOrEqual(1.1);
      if (c > Math.max(...otras)) laMasLarga++;
      posiciones[otras.filter((x) => x > c).length]++;
    }
    // Estrictamente la más larga en a lo más el 40% del banco…
    expect(laMasLarga / preguntas.length).toBeLessThanOrEqual(0.4);
    // …y ninguna posición por largo (1ª, 2ª, 3ª…) concentra más de la mitad de las respuestas.
    for (const n of posiciones) expect(n / preguntas.length).toBeLessThanOrEqual(0.5);
  });

  it('la sesión baraja 5 alternativas y el resultado separa buenas, malas e incompletas, y sin responder', () => {
    const sesion = armarSesion(crearRng(7), CONCEPTOS.n1, 10);
    expect(sesion).toHaveLength(10);
    for (const s of sesion) expect(s.alternativas.map((a) => a.tipo).sort()).toEqual(['completa', 'incompleta', 'incompleta', 'incorrecta', 'incorrecta']);
    const idx = (i: number, tipo: string) => sesion[i].alternativas.findIndex((a) => a.tipo === tipo);
    const respuestas = sesion.map((_, i) => (i < 5 ? idx(i, 'completa') : i < 7 ? idx(i, 'incompleta') : i < 8 ? idx(i, 'incorrecta') : null));
    const r = resultadoSesion(sesion, respuestas);
    expect(r).toMatchObject({ total: 10, buenas: 5, malas: 3, incompletas: 2, noRespondidas: 2, pctBuenas: 50, pctMalas: 30, pctNoRespondidas: 20 });
    expect(r.paraReforzar.map((p) => p.id)).toEqual(sesion.slice(5, 8).map((s) => s.pregunta.id));
    expect(r.sinResponder).toHaveLength(2);
  });

  it('los porcentajes siempre suman 100 y el avance se guarda y migra', () => {
    const sesion = armarSesion(crearRng(3), CONCEPTOS.n2, 3);
    const r = resultadoSesion(sesion, [sesion[0].alternativas.findIndex((a) => a.tipo === 'completa'), null, null]);
    expect(r.pctBuenas + r.pctMalas + r.pctNoRespondidas).toBe(100);
    let p = registrarConceptos(progresoInicial(), 'n2', 70, '2026-11-14');
    p = registrarConceptos(p, 'n2', 50, '2026-11-15');
    expect(p.conceptos.n2).toEqual({ sesiones: 2, mejor: 70, ultima: 50, fecha: '2026-11-15' });
    expect(migrar(JSON.parse(JSON.stringify(p))).conceptos.n2).toEqual(p.conceptos.n2);
    expect(migrar({ conceptos: { n1: { mejor: 'x' } } }).conceptos.n1.mejor).toBe(0);
  });
});

describe('trivia y situaciones', () => {
  const archivos = import.meta.glob<{ id: string; opciones: string[]; correcta: number }[]>(
    '../content/nivel*/{preguntas,situaciones}.json',
    { eager: true, import: 'default' },
  );
  const preguntas = Object.values(archivos).flat();

  it('el largo de las alternativas no delata la respuesta completa', () => {
    expect(preguntas.length).toBeGreaterThan(300);
    let laMasLarga = 0;
    const posiciones = [0, 0, 0, 0];
    for (const p of preguntas) {
      const c = p.opciones[p.correcta].length;
      const otras = p.opciones.filter((_, i) => i !== p.correcta).map((t) => t.length);
      // Nunca mucho más larga que la alternativa incorrecta más larga.
      expect(c / Math.max(...otras), p.id).toBeLessThanOrEqual(1.1);
      if (c > Math.max(...otras)) laMasLarga++;
      posiciones[otras.filter((x) => x > c).length]++;
    }
    // Estrictamente la más larga en a lo más el 40% del banco…
    expect(laMasLarga / preguntas.length).toBeLessThanOrEqual(0.4);
    // …y ninguna posición por largo (1ª, 2ª, 3ª, 4ª) concentra más de la mitad de las respuestas.
    for (const n of posiciones) expect(n / preguntas.length).toBeLessThanOrEqual(0.5);
  });
});
