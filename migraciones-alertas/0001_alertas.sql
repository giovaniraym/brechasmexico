-- Quién pidió alertas por correo. Es una base aparte: aquí no va ningún caso, y nada de esto entra en los respaldos del registro.
-- Los correos se guardan cifrados. La clave es un secreto del Worker y no está en ninguna tabla.
CREATE TABLE personas (
  id TEXT PRIMARY KEY,
  -- Sirve para reconocer un correo sin poder leerlo.
  huella TEXT NOT NULL UNIQUE,
  correo TEXT NOT NULL,
  confirmada TEXT NOT NULL
) STRICT;

-- Los nombres que marcó cada quien.
CREATE TABLE marcas (
  persona TEXT NOT NULL REFERENCES personas (id) ON DELETE CASCADE,
  nombre TEXT NOT NULL,
  PRIMARY KEY (persona, nombre)
) STRICT, WITHOUT ROWID;
CREATE INDEX marcas_nombre ON marcas (nombre);

-- Lo que alguien pidió y todavía no confirma. Se borra al confirmar o a las 48 horas.
CREATE TABLE pedidos (
  id TEXT PRIMARY KEY,
  huella TEXT NOT NULL UNIQUE,
  correo TEXT NOT NULL,
  nombres TEXT NOT NULL CHECK (json_valid(nombres)),
  creado TEXT NOT NULL,
  -- Vacío mientras el correo para confirmar no ha salido.
  enviado TEXT
) STRICT;

-- Un caso se avisa una sola vez. La fila se queda para que no se repita.
CREATE TABLE avisos (
  caso TEXT NOT NULL,
  tipo TEXT NOT NULL CHECK (tipo IN ('nuevo', 'desmentido')),
  creado TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
  -- Vacío mientras se espera a que la página del caso esté en la web.
  repartido TEXT,
  PRIMARY KEY (caso, tipo)
) STRICT, WITHOUT ROWID;

-- La cola: a quién le falta recibir qué. La fila se borra al enviar.
CREATE TABLE envios (
  persona TEXT NOT NULL REFERENCES personas (id) ON DELETE CASCADE,
  caso TEXT NOT NULL,
  tipo TEXT NOT NULL,
  desde TEXT NOT NULL,
  intentos INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (persona, caso, tipo)
) STRICT, WITHOUT ROWID;
CREATE INDEX envios_desde ON envios (desde);

-- Cuántos correos salieron cada día, para no pasar el límite del plan.
CREATE TABLE dias (
  dia TEXT PRIMARY KEY,
  confirmaciones INTEGER NOT NULL DEFAULT 0,
  avisos INTEGER NOT NULL DEFAULT 0
) STRICT, WITHOUT ROWID;
