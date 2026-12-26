FROM ubuntu:22.04

ENV DEBIAN_FRONTEND=noninteractive
RUN apt-get update \
    && apt-get install -y --no-install-recommends ca-certificates libasound2 libpulse0 \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app
# الملفات المصدَّرة من Godot (Linux Server preset) توضع في مجلد server/
COPY server/ /app/

ENV GODOT_SILENCE_ROOT_WARNING=1
EXPOSE 9080

CMD ["./royale-server.x86_64", "--headless", "--", "--server"]
