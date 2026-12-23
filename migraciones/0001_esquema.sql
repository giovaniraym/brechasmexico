-- La base del registro. Aquí va solo la forma de las tablas: los datos nunca se escriben en este archivo.
-- Cada caso se guarda completo en `ficha`. Las demás columnas salen de ella y sirven para buscar y ordenar.
CREATE TABLE casos (
  id TEXT PRIMARY KEY CHECK (id GLOB '[a-z0-9]*' AND id NOT GLOB '*[^a-z0-9-]*'),
  orden INTEGER NOT NULL DEFAULT 0,
  ficha TEXT NOT NULL CHECK (json_valid(ficha)),
  fecha TEXT GENERATED ALWAYS AS (ficha ->> '$.fecha') VIRTUAL,
  entidad TEXT GENERATED ALWAYS AS (ficha ->> '$.entidad') VIRTUAL,
  estado TEXT GENERATED ALWAYS AS (ficha ->> '$.estado') VIRTUAL,
  riesgo TEXT GENERATED ALWAYS AS (ficha ->> '$.riesgo') VIRTUAL,
  conteo TEXT GENERATED ALWAYS AS (ficha ->> '$.conteo.estado') VIRTUAL,
  -- Estas reglas valen también para lo que se cambie a mano desde el panel de Cloudflare.
  CHECK (ficha ->> '$.id' IS id),
  CHECK (coalesce(ficha ->> '$.fecha' GLOB '[12][0-9][0-9][0-9]-[01][0-9]-[0-3][0-9]', 0)),
  CHECK (coalesce(ficha ->> '$.estado' IN ('confirmada', 'documentada', 'presunta', 'disputada', 'desmentida'), 0)),
  CHECK (coalesce(ficha ->> '$.riesgo' IN ('muy-alto', 'alto', 'medio', 'bajo', 'sin-evaluar'), 0)),
  CHECK (coalesce(ficha ->> '$.conteo.estado' IN ('cuenta', 'sin-datos', 'fuera-mexico', 'contenido'), 0)),
  CHECK (coalesce(json_array_length(ficha, '$.fuentes') > 0, 0))
) STRICT;

-- Lo demás de datos/: ingresos, respuestas, instituciones, anexos. Una fila por cada elemento de cada archivo.
CREATE TABLE piezas (
  archivo TEXT NOT NULL,
  parte TEXT NOT NULL,
  clave TEXT NOT NULL,
  orden INTEGER NOT NULL,
  valor TEXT NOT NULL,
  PRIMARY KEY (archivo, parte, clave)
) STRICT, WITHOUT ROWID;

-- Qué cambió, cuándo y por qué. Lo llenan los disparadores de abajo, así que también queda lo que se cambie a mano.
CREATE TABLE cambios (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  cuando TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
  motivo TEXT NOT NULL,
  archivo TEXT NOT NULL,
  clave TEXT NOT NULL,
  antes TEXT,
  despues TEXT
) STRICT;
CREATE INDEX cambios_clave ON cambios (clave, id);

-- El motivo de lo que se está guardando. Solo tiene una fila mientras dura el guardado.
CREATE TABLE sesion (id INTEGER PRIMARY KEY CHECK (id = 1), motivo TEXT NOT NULL, version INTEGER NOT NULL) STRICT;
-- Si alguien guardó otra cosa mientras tanto, se detiene todo y no se escribe nada.
CREATE TRIGGER sesion_al_dia BEFORE INSERT ON sesion
WHEN NEW.version <> (SELECT coalesce(max(id), 0) FROM cambios)
BEGIN SELECT RAISE(ABORT, 'La base cambió desde que la bajaste'); END;

CREATE TRIGGER casos_alta AFTER INSERT ON casos
BEGIN
  INSERT INTO cambios (motivo, archivo, clave, antes, despues) VALUES (coalesce((SELECT motivo FROM sesion), 'Sin motivo: se hizo a mano'), 'casos', NEW.id, NULL, NEW.ficha);
END;
CREATE TRIGGER casos_cambio AFTER UPDATE ON casos WHEN OLD.ficha <> NEW.ficha
BEGIN
  INSERT INTO cambios (motivo, archivo, clave, antes, despues) VALUES (coalesce((SELECT motivo FROM sesion), 'Sin motivo: se hizo a mano'), 'casos', NEW.id, OLD.ficha, NEW.ficha);
END;
CREATE TRIGGER casos_baja AFTER DELETE ON casos
BEGIN
  INSERT INTO cambios (motivo, archivo, clave, antes, despues) VALUES (coalesce((SELECT motivo FROM sesion), 'Sin motivo: se hizo a mano'), 'casos', OLD.id, OLD.ficha, NULL);
END;
CREATE TRIGGER piezas_alta AFTER INSERT ON piezas
BEGIN
  INSERT INTO cambios (motivo, archivo, clave, antes, despues) VALUES (coalesce((SELECT motivo FROM sesion), 'Sin motivo: se hizo a mano'), NEW.archivo, NEW.parte || '/' || NEW.clave, NULL, NEW.valor);
END;
CREATE TRIGGER piezas_cambio AFTER UPDATE ON piezas WHEN OLD.valor <> NEW.valor
BEGIN
  INSERT INTO cambios (motivo, archivo, clave, antes, despues) VALUES (coalesce((SELECT motivo FROM sesion), 'Sin motivo: se hizo a mano'), NEW.archivo, NEW.parte || '/' || NEW.clave, OLD.valor, NEW.valor);
END;
CREATE TRIGGER piezas_baja AFTER DELETE ON piezas
BEGIN
  INSERT INTO cambios (motivo, archivo, clave, antes, despues) VALUES (coalesce((SELECT motivo FROM sesion), 'Sin motivo: se hizo a mano'), OLD.archivo, OLD.parte || '/' || OLD.clave, OLD.valor, NULL);
END;
