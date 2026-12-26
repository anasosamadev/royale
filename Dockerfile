FROM ubuntu:22.04

ENV DEBIAN_FRONTEND=noninteractive
RUN apt-get update \
    && apt-get install -y --no-install-recommends ca-certificates libasound2 libpulse0 nginx gettext-base \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# نسخة السيرفر المصدَّرة من Godot (Linux Server preset) تُوضع في server/ وقت البناء
# (مش مرفوعة على git — راجع DEPLOY.md)
COPY server/ /app/server/
COPY deploy/nginx.conf.template /etc/nginx/nginx.conf.template
COPY deploy/entrypoint.sh /app/entrypoint.sh
RUN chmod +x /app/server/royale-server.x86_64 /app/entrypoint.sh

ENV GODOT_SILENCE_ROOT_WARNING=1
ENV PORT=8080
ENV GAME_PORT=9080
EXPOSE 8080

CMD ["/app/entrypoint.sh"]
