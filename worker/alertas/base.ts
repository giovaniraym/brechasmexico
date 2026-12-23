// La base de las alertas: personas, lo que marcaron y cuántos correos caben hoy.
import type { EntornoMcp } from '../mcp.ts';
import { PARA_CONFIRMAR, POR_DIA, type EntornoEnvio } from './envio.ts';
import { llaves, type Llaves } from './llaves.ts';

export interface Sentencia {
  bind(...v: unknown[]): Sentencia;
  all<T>(): Promise<{ results: T[] }>;
}
export interface Base {
  prepare(sql: string): Sentencia;
  /** Todo junto: si algo falla, no se escribe nada. */
  batch(s: Sentencia[]): Promise<unknown>;
}
export interface EntornoAlertas extends EntornoEnvio, Pick<EntornoMcp, 'BD'> {
  ALERTAS?: Base;
  ALERTAS_LLAVE?: string;
  TURNSTILE_SECRETO?: string;
  LIMITE_ALERTAS?: { limit(o: { key: string }): Promise<{ success: boolean }> };
}
/** Lo que hace falta para trabajar, ya comprobado. */
export interface Listo {
  env: EntornoAlertas;
  base: Base;
  registro: NonNullable<EntornoMcp['BD']>;
  llaves: Llaves;
}

export async function prepara(env: EntornoAlertas): Promise<Listo | undefined> {
  if (!env.ALERTAS || !env.BD || !env.ALERTAS_LLAVE || !(env.RESEND_CLAVE || env.ALERTAS_PRUEBA)) {
    return undefined;
  }
  return { env, base: env.ALERTAS, registro: env.BD, llaves: await llaves(env.ALERTAS_LLAVE) };
}

export const ahora = () => new Date().toISOString();
export const hace = (horas: number) => new Date(Date.now() - horas * 36e5).toISOString();
export const todos = async <T>(b: Pick<Base, 'prepare'>, sql: string, ...v: unknown[]) =>
  (
    await b
      .prepare(sql)
      .bind(...v)
      .all<T>()
  ).results;

/** Borra todo lo de un correo: la persona, su lista, lo que tenga en cola y lo que no haya confirmado. */
export const borra = (base: Base, huella: string) => {
  const suya = 'persona IN (SELECT id FROM personas WHERE huella = ?)';
  return base.batch([
    base.prepare(`DELETE FROM envios WHERE ${suya}`).bind(huella),
    base.prepare(`DELETE FROM marcas WHERE ${suya}`).bind(huella),
    base.prepare('DELETE FROM personas WHERE huella = ?').bind(huella),
    base.prepare('DELETE FROM pedidos WHERE huella = ?').bind(huella),
  ]);
};

type Clase = 'confirmaciones' | 'avisos';
const CABE: Record<Clase, string> = {
  confirmaciones: `confirmaciones + avisos < ${POR_DIA} AND (confirmaciones < ${PARA_CONFIRMAR} OR NOT EXISTS (SELECT 1 FROM envios))`,
  avisos: `confirmaciones + avisos < ${POR_DIA} AND avisos < ${POR_DIA - PARA_CONFIRMAR}`,
};
const dia = () => ahora().slice(0, 10);

/** Si todavía sale hoy un correo para confirmar. */
export const cabeHoy = async (base: Base) =>
  !(await todos(base, `SELECT 1 FROM dias WHERE dia = ? AND NOT (${CABE.confirmaciones})`, dia())).length;

/** Aparta un lugar de los que quedan hoy. Lo hace en un solo paso para que dos envíos no tomen el mismo. */
export const aparta = async (base: Base, c: Clase) =>
  (
    await todos(
      base,
      `INSERT INTO dias (dia, ${c}) VALUES (?, 1) ON CONFLICT (dia) DO UPDATE SET ${c} = ${c} + 1 WHERE ${CABE[c]} RETURNING dia`,
      dia(),
    )
  ).length > 0;

/** Regresa el lugar de un correo que al final no salió. */
export const regresa = (base: Base, c: Clase) =>
  todos(base, `UPDATE dias SET ${c} = max(${c} - 1, 0) WHERE dia = ?`, dia());
