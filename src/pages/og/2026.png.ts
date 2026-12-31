import { ANIO, avisaron, casos, firmes, sancionados } from '../../lib/informe';
import { png, tarjetaInforme } from '../../lib/tarjeta';

export const GET = async () =>
  png(
    await tarjetaInforme(ANIO, casos.length, [
      [firmes, 'confirmados o con pruebas revisadas'],
      [avisaron, 'donde consta que avisaron'],
      [sancionados, 'con una sanción que hayamos localizado'],
    ]),
  );
