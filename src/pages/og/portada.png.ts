import { png, portada } from '../../lib/tarjeta';

export const GET = async () => png(await portada());
