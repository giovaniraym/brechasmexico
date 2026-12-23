# Los datos y la base

El registro completo vive en una base [D1](https://developers.cloudflare.com/d1/) de Cloudflare, no en este repositorio. Aquí solo hay una muestra, en `datos-muestra/`. `migraciones/` trae la forma de las tablas, sin datos.

La web se arma con la carpeta `datos/`, que git ignora. Si no existe, usa `datos-muestra/`.

## De dónde salen los casos

De fuentes públicas: medios, autoridades, investigadores y las propias entidades. Cada caso enlaza las suyas. Aquí no se guardan ni se enlazan los datos filtrados.

## Qué tan probado está un caso

| Valor de `estado` | En la web | Qué quiere decir |
| --- | --- | --- |
| `confirmada` | Confirmado | La entidad o una autoridad lo reconoce |
| `documentada` | Con pruebas revisadas | Prensa o investigadores revisaron evidencia |
| `presunta` | Reportado | Solo consta la denuncia o lo que dice el atacante |
| `disputada` | En disputa | La entidad lo niega o lo contradice, y no localizamos una prueba que lo resuelva |
| `desmentida` | Desmentido con pruebas | Se demostró que los datos no eran reales o no eran de la entidad |

## Los campos

Están en [`src/lib/esquema.ts`](../src/lib/esquema.ts), con sus reglas. Si un caso no las cumple, la web no compila. `casos.json` de la muestra sirve de ejemplo.

## Trabajar con la base

Esto es para quien mantiene un registro, porque necesita su cuenta de Cloudflare.

```sh
npm run bd crear                  # la primera vez: crea la base y sus tablas
npm run bd bajar                  # trae el registro a datos/
npm run bd caso telcel-2026       # abre un caso en editar/, o prepara uno nuevo
npm run bd guardar "el motivo"    # revisa el cambio, lo enseña, pregunta y lo guarda
npm run bd historial telcel-2026  # qué cambió, cuándo y por qué
npm run bd respaldo               # copia completa en respaldos/
npm run bd restaurar respaldos/ARCHIVO.json
npm run publicar                  # le pide a Vercel que arme la web con lo que hay en la base
```

Cada `guardar` hace antes un respaldo. Si la base cambió desde que la bajaste, o si vas a borrar más de cinco elementos, se detiene. El historial lo escribe la propia base, así que también anota lo que se cambie a mano desde el panel de Cloudflare. No subas `datos/`, `editar/` ni `respaldos/`.

## Probar sin cuenta

Con la muestra, en una base de tu computadora:

```sh
npm run bd:local crear
npm run bd:local muestra
npm run probar      # la web, los formularios y el MCP en http://localhost:8787
```
