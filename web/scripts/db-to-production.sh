#!/usr/bin/env bash
# Copia la base local (Docker) a una base de producción VACÍA: esquema, productos, fotos,
# categorías, configuración y usuarios. No copia sesiones ni preferencias del panel.
# No necesita permisos de superusuario (sirve con Neon, Supabase, Railway...).
#
#   PROD_DATABASE_URL='postgres://usuario:clave@host/base?sslmode=require' bash scripts/db-to-production.sh
#
# Se niega a correr si la base de destino ya tiene tablas, para no pisar datos reales.
set -euo pipefail
cd "$(dirname "$0")/.."

if [ -z "${PROD_DATABASE_URL:-}" ]; then
  echo "Falta PROD_DATABASE_URL (la conexión a la base de producción)." >&2
  exit 1
fi

existing=$(docker compose exec -T -e URL="$PROD_DATABASE_URL" postgres sh -c \
  'psql "$URL" -tAc "select count(*) from information_schema.tables where table_schema = '"'"'public'"'"'"')
if [ "$existing" != "0" ]; then
  echo "La base de destino ya tiene $existing tablas. Por seguridad no se copia nada." >&2
  exit 1
fi

# Las migraciones que ya están en el esquema local quedan registradas como aplicadas.
migs=$(ls src/migrations/*.ts | grep -v index | xargs -n1 basename | sed 's/\.ts$//' \
  | sed "s/.*/('&',1,now(),now())/" | paste -sd, -)

echo "Copiando la base local a producción..."
docker compose exec -T -e URL="$PROD_DATABASE_URL" -e MIGS="$migs" postgres sh -c '
  set -e
  pg_dump -U mouseshop -d mouseshop --no-owner --no-privileges \
    --exclude-table-data=payload_migrations \
    --exclude-table-data="payload_locked_documents*" \
    --exclude-table-data="payload_preferences*" \
    --exclude-table-data=payload_kv \
    --exclude-table-data=users_sessions \
  | psql "$URL" -q -v ON_ERROR_STOP=1 > /dev/null
  psql "$URL" -q -c "INSERT INTO payload_migrations (name, batch, updated_at, created_at) VALUES $MIGS;"
  psql "$URL" -tAc "select count(*) || '"'"' productos, '"'"' || (select count(*) from media) || '"'"' fotos, '"'"' || (select count(*) from users) || '"'"' usuarios'"'"' from products"
'
echo "Listo. Falta subir las fotos al bucket: npm run media:upload"
