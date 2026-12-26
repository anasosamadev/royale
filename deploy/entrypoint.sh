#!/bin/sh
set -e

export PORT="${PORT:-8080}"
export GAME_PORT="${GAME_PORT:-9080}"

envsubst '${PORT} ${GAME_PORT}' < /etc/nginx/nginx.conf.template > /etc/nginx/nginx.conf

/app/server/royale-server.x86_64 --headless -- --server &
GAME_PID=$!

nginx -g 'daemon off;' &
NGINX_PID=$!

trap 'kill $GAME_PID $NGINX_PID 2>/dev/null; exit 0' INT TERM

wait -n $GAME_PID $NGINX_PID || true
kill $GAME_PID $NGINX_PID 2>/dev/null || true
exit 0
