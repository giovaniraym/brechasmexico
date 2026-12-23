// El correo para preguntarle a cada una de “Mis empresas” qué datos tiene de ti. Se arma en el navegador y no se envía desde aquí.
import { enlaceLey, LEYES } from '../data/leyes.ts';
import { esc, SIN_DUENO, slug, type Breve } from './vistas.ts';

export const ASUNTO = 'Solicitud de acceso a mis datos personales';

/** Las sociedades de información crediticia tienen su propia ley: LFPDPPP, artículo 1. */
const BURO = /^(Buró|Círculo) de Crédito/;
/** El registro a veces junta a varias en un nombre. */
const VARIAS = /,|^\d|^(Al menos|Cinco|Seis) | y otr/;

const aQuien = (nombre: string) => (nombre === 'CURP (RENAPO)' ? 'RENAPO' : nombre.replace(/ \(.*$/, ''));

/** Si es del gobierno o un partido, le toca la ley general. Si es una empresa, la federal. */
export const esPublica = (casos: Pick<Breve, 'tipo'>[]) =>
  casos.filter((c) => c.tipo !== 'empresa').length * 2 > casos.length;

export function pregunta(nombre: string, publica: boolean) {
  const [dirigida, ley, acceso, aviso, plazo] = publica
    ? (['A la Unidad de Transparencia de', LEYES.general.nombre, 38, 34, 45] as const)
    : (['Al departamento de datos personales de', LEYES.federal.nombre, 22, 19, 31] as const);
  return `${dirigida} ${aQuien(nombre)}:

Me llamo [tu nombre completo]. Con base en el artículo ${acceso} de la ${ley}, pido acceso a mis datos personales. Por favor respondan por escrito:

1. Qué datos personales míos tienen y de dónde los obtuvieron.
2. Para qué los usan y con quién los han compartido.
3. Si alguna vulneración de seguridad afectó mis datos. Si fue así, cuándo pasó, qué datos fueron y qué medidas tomaron (artículo ${aviso}).

Pueden responderme y mandarme los datos a este correo: [tu correo].
Para que me ubiquen en sus registros: [número de cliente, de afiliación o de cuenta, si tienes].

Adjunto copia de mi identificación, con los datos innecesarios cubiertos.

El artículo ${plazo} les da un plazo máximo de 20 días hábiles para responder. Les pido que me confirmen que recibieron esta solicitud.

[Tu nombre completo]
[Fecha]`;
}

const liga = (ley: keyof typeof LEYES, n: number) =>
  `<a href="${enlaceLey(ley, n)}">${LEYES[ley].corto}, artículo ${n}</a>`;

function dentro(nombre: string, publica: boolean) {
  if (BURO.test(nombre)) {
    return `<p>No necesitas este correo. Pídele tu <a href="https://www.burodecredito.com.mx/generales/centro-de-ayuda/reporte-de-credito-especial.html">Reporte de Crédito Especial</a>, que dice qué créditos tienes a tu nombre. Es gratis una vez cada 12 meses si lo pides por correo electrónico (${liga('buros', 41)}).</p>`;
  }
  const id = `pregunta-${slug(nombre)}`;
  return `${VARIAS.test(nombre) ? '<p>Son varias. Manda uno a cada una y cambia el nombre del principio.</p>' : ''}<p>${
    publica
      ? 'Mándalo a su Unidad de Transparencia. También puedes pedirlo en la <a href="https://www.plataformadetransparencia.org.mx/">Plataforma Nacional de Transparencia</a>.'
      : 'Mándalo al correo para datos personales que viene en su aviso de privacidad.'
  }</p>
<p><b>Asunto:</b> ${ASUNTO}</p>
<label class="oculto" for="${id}">Correo para ${esc(nombre)}</label>
<textarea id="${id}" rows="14">${esc(pregunta(nombre, publica))}</textarea>
<button class="boton" type="button" data-copiar="#${id}">Copiar el correo</button>
<p class="ojo">${
    publica
      ? `Tienen 20 días hábiles para responder y pueden ampliarlo 10 más (${liga('general', 45)}). Si no contestan, tienes 15 días hábiles para presentar un recurso de revisión (${liga('general', 95)}).`
      : `Tienen 20 días hábiles para responder y pueden ampliarlo una vez por otros 20 (${liga('federal', 31)}). Si no contestan, puedes reclamar ante la Secretaría Anticorrupción y Buen Gobierno (${liga('federal', 40)}).`
  }</p>`;
}

/** Un nombre de la lista con su correo. Vacío si no se sabe a quién escribirle. */
export const cajaDePregunta = (nombre: string, casos: Breve[]) =>
  !casos.length || SIN_DUENO.test(nombre)
    ? ''
    : `<details class="de-quien" data-p="${esc(nombre)}"><summary>${esc(nombre)}</summary>${dentro(nombre, esPublica(casos))}</details>`;
