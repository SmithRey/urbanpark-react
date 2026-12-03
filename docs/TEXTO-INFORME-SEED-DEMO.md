# Texto sugerido para el informe (Word) — SEED_DEMO y cuentas demo

Copia y pega en **§4** (variables de entorno) y/o **§7** (pruebas / evidencia de login).

## Variables en Production

En Vercel (Production) se configuró `SEED_DEMO=false` y `ALLOW_REGISTRATION=false`. Con ello la API **no** vuelve a crear usuarios ni vehículos de demostración en cada despliegue ni en cada arranque de la función serverless.

## Coherencia con las cuentas de prueba en capturas

Las cuentas de prueba usadas en la evidencia (`admin@urbanpark.com`, `caja@urbanpark.com`) se crearon durante la configuración inicial (sembrado controlado o un despliegue temporal con `SEED_DEMO=true` / pruebas contra Supabase). En Production permanece `SEED_DEMO=false`.

Eso significa:

- **No hay contradicción:** las filas ya existen en la tabla `users` de Supabase.
- **Sí hay control:** nuevos deploys no insertan de nuevo esas cuentas ni datos demo de vehículos.

## Frase corta (una línea)

> Las cuentas de prueba usadas en la evidencia se crearon durante la configuración inicial (sembrado controlado o `SEED_DEMO` temporal); en Production permanece `SEED_DEMO=false`.