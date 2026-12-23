// A qué instituciones se le anota un caso. No lee ningún archivo: recibe lo que trae instituciones.json.
// Regla: van juntos si son la misma institución o una parte de ella. Las secretarías y corporaciones de un gobierno estatal
// o municipal van con su gobierno. Las fiscalías, los congresos, los tribunales, las universidades y los organismos
// descentralizados van aparte. Lo que no está en la lista es una institución por sí misma, con su nombre del registro.
export interface Institucion {
  n: string;
  /** Los nombres con los que aparece en el registro. */
  e: string[];
  /** Casos que la mencionan sin que conste que los datos salieron de ella. Se enseñan aparte y no se le cuentan. */
  m?: string[];
  nota?: string;
  /** Los ingresos que tienen sus casos son de otra institución. */
  sinDinero?: boolean;
}

export interface Grupos {
  instituciones: Institucion[];
  /** Un caso que nombra a varias por su nombre se le anota a cada una. */
  reparto: Record<string, string[]>;
  /** No se sabe de quién eran los datos, o el caso habla de muchas a la vez. */
  aparte: string[];
}

/** Da la función que dice las instituciones de un caso. Vacío si no se sabe de quién eran los datos. */
export function agrupa({ instituciones, reparto, aparte }: Grupos) {
  const sinDueno = new Set(aparte);
  const suNombre = new Map(instituciones.flatMap((i) => i.e.map((e) => [e, i.n] as const)));
  return ({ entidad }: { entidad: string }) =>
    sinDueno.has(entidad)
      ? []
      : (reparto[entidad] ?? [suNombre.get(entidad) ?? entidad.replace(/ \(.*$/, '')]);
}
