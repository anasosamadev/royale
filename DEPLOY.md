# Royale — نشر السيرفر (Dedicated Server)

السيرفر هو نفس مشروع Godot، بيتشغل `--headless` بدون لاعب محلي، وبيستقبل اتصالات WebSocket.
أمامه nginx في Docker: بيقدّم `/healthz` (200) للـhealth check، وبيوجّه باقي الطلبات (WebSocket) للسيرفر.

## 1) بناء نسخة السيرفر (Linux headless)
```bash
cd godot-royale
/tmp/tc/bin/Godot_v4.8-stable_linux.x86_64 --headless --path . \
  --export-release "Linux Server" build/server/royale-server.x86_64
```
الناتج ~83 ميجا و**مش مرفوع على git** (في `.gitignore`). يتحط في `server/` وقت بناء الـDocker فقط.

## 2) تشغيل محلي
```bash
./build/server/royale-server.x86_64 --headless -- --server
# من اللعبة: لعب أونلاين → ws://<IP>:9080
```
(للاتصال من تليفون على نفس الشبكة: استخدم IP الجهاز، وافتح بورت 9080.)

## 3) Docker (فيه nginx + health endpoint)
```bash
mkdir -p server && cp build/server/royale-server.x86_64 server/
docker build -t royale-server .
docker run -p 8080:8080 royale-server
# health: http://localhost:8080/healthz
# اللعبة: ws://localhost:8080
```

## 4) Render
1. New → **Web Service** → اختَر الريبو → Environment: **Docker**.
2. Render بيحقن `PORT`؛ الـentrypoint بيحطه في nginx. البورت الداخلي للسيرفر `GAME_PORT=9080`.
3. Health Check Path: `/healthz`.
4. قبل أول نشر لازم ملف `server/royale-server.x86_64` يوصل للـimage. اختَر واحدة من:
   - **Render Disk / Build step**: أمر بناء بينزّل الملف من مكان خارجي (Release asset أو S3).
   - **Docker build arg** مع ملف مرفوع مؤقتاً على GitHub Release.
   - أو نرفعه على الريبو **مرة واحدة وقت النشر** ثم نرجّعه للـ`.gitignore` (بيضخّم الريبو 83 ميجا).
5. الخطة المجانية بتنيّم الخدمة بعد ١٥ دقيقة بدون استخدام؛ أول اتصال بعد النوم ياخد ~٣٠ ثانية.

## المطلوب من أنس
- الوصول لحساب Render (إيميل/باسورد) أو API key، أو موافقة إننا نعمل حساب جديد بإيميله `oshimaa473@gmail.com`.
- تأكيد: خطة مجانية (بتنام) ولا مدفوعة (شغال ٢٤/٧)؟

## ملاحظات
- كل العملاء لازم يكونوا على نفس نسخة المشروع (نفس بروتوكول الـRPC).
- السيرفر مرجع للبوتات والزون والضرر؛ العميل بيبعت حركته وضرباته بس.
- اختبار محلي مؤكد: السيرفر بيطبع `PEER_JOINED`/`HELLO`، والعميل بيطبع `JOINED ... players=1 bots=12`.
