// Lo que protege los correos: se cifran, se reconocen con una huella y cada enlace lleva una clave que no está en la base.
// Todo sale de un solo secreto, ALERTAS_LLAVE. Si se pierde, los correos guardados ya no se pueden leer.
const texto = new TextEncoder();

const enBase64 = (b: Uint8Array) => btoa(String.fromCharCode(...b));
const deBase64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
const paraEnlace = (b: Uint8Array) =>
  enBase64(b).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '');

export const nuevoId = () => paraEnlace(crypto.getRandomValues(new Uint8Array(16)));

/** Compara sin que el tiempo que tarda diga en qué letra falló. */
export function iguales(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}

export async function hmac(clave: Uint8Array<ArrayBuffer> | CryptoKey, mensaje: string): Promise<Uint8Array> {
  const k =
    clave instanceof CryptoKey
      ? clave
      : await crypto.subtle.importKey('raw', clave, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return new Uint8Array(await crypto.subtle.sign('HMAC', k, texto.encode(mensaje)));
}

/** Para qué sirve cada enlace: confirmar lo que se pidió, o cambiar la lista y darse de baja. */
export type Uso = 'confirmar' | 'persona';
const LARGO_ID = 22;

export async function llaves(secreto: string) {
  const cruda = deBase64(secreto);
  if (cruda.length < 32) throw new Error('ALERTAS_LLAVE es muy corta.');
  const raiz = await crypto.subtle.importKey('raw', cruda, 'HKDF', false, ['deriveKey']);
  const deriva = (para: string, tipo: AesKeyGenParams | HmacKeyGenParams, usos: KeyUsage[]) =>
    crypto.subtle.deriveKey(
      { name: 'HKDF', hash: 'SHA-256', salt: new Uint8Array(), info: texto.encode(`alertas/${para}`) },
      raiz,
      tipo,
      false,
      usos,
    );
  const firma: HmacKeyGenParams = { name: 'HMAC', hash: 'SHA-256', length: 256 };
  const [cifra, huellas, enlaces] = await Promise.all([
    deriva('correo', { name: 'AES-GCM', length: 256 }, ['encrypt', 'decrypt']),
    deriva('huella', firma, ['sign']),
    deriva('enlace', firma, ['sign']),
  ]);
  const sello = async (uso: Uso, id: string) =>
    paraEnlace((await hmac(enlaces, `${uso}:${id}`)).slice(0, 24));

  return {
    huella: async (correo: string) => paraEnlace(await hmac(huellas, correo.trim().toLowerCase())),
    /** El `id` va ligado al texto cifrado: el de una persona no sirve en la fila de otra. */
    async cifra(correo: string, id: string) {
      const iv = crypto.getRandomValues(new Uint8Array(12));
      const c = await crypto.subtle.encrypt(
        { name: 'AES-GCM', iv, additionalData: texto.encode(id) },
        cifra,
        texto.encode(correo),
      );
      return `1.${enBase64(iv)}.${enBase64(new Uint8Array(c))}`;
    },
    async descifra(guardado: string, id: string) {
      const [, iv, c] = guardado.split('.');
      const t = await crypto.subtle.decrypt(
        { name: 'AES-GCM', iv: deBase64(iv!), additionalData: texto.encode(id) },
        cifra,
        deBase64(c!),
      );
      return new TextDecoder().decode(t);
    },
    ficha: async (uso: Uso, id: string) => id + (await sello(uso, id)),
    /** El id que trae una ficha, si la hicimos nosotros y es para ese uso. */
    async abre(uso: Uso, ficha: unknown): Promise<string | undefined> {
      if (typeof ficha !== 'string' || !/^[\w-]{54}$/.test(ficha)) return undefined;
      const id = ficha.slice(0, LARGO_ID);
      return iguales(ficha.slice(LARGO_ID), await sello(uso, id)) ? id : undefined;
    },
  };
}
export type Llaves = Awaited<ReturnType<typeof llaves>>;
