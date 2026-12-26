# Royale — نشر السيرفر (Dedicated Server)

السيرفر هو نفس مشروع Godot لكن بيتشغل `--headless` وبدون لاعب محلي، وبيستقبل اتصالات WebSocket على بورت 9080.

## 1) بناء نسخة السيرفر (Linux headless)
```bash
cd godot-royale
export JAVA_HOME=/tmp/tc/jdk/jdk-17.0.21.1+2
/tmp/tc/bin/Godot_v4.8-stable_linux.x86_64 --headless --path . \
  --export-release "Linux Server" build/royale-server.x86_64
```
(محتاج قالب `linux_release.x86_64` من export templates + بريست "Linux Server" بـ `dedicated_server=true`.)

## 2) التشغيل محلياً
```bash
./build/royale-server.x86_64 --headless -- --server
# اللاعبين: افتح اللعبة → لعب أونلاين → ws://<IP>:9080
```

## 3) Docker
```bash
docker build -t royale-server .
docker run -p 9080:9080 royale-server
```

## 4) Render
1. ارفع مجلد `server/` (الملفات المصدَّرة) + `Dockerfile` على ريبو GitHub.
2. Render → New → **Web Service** → اختَر الريبو → Environment: Docker.
3. البورت 9080. Render بيحقن `PORT` في البيئة؛ لازم السيرفر يقرأ `PORT` (حالياً 9080 ثابت — يتعدّل).
4. مهم: Render بيعمل health check على HTTP. سيرفر WebSocket في Godot بيرد على طلبات HTTP العادية بخطأ، فمحتاج إما:
   - Health Check Path يرجّع 200 (نضيف HTTP responder بسيط)، أو
   - خدمة TCP/Background Worker (مش متاحة في الخطة المجانية).
5. الخطة المجانية بتنيّم الخدمة بعد ١٥ دقيقة بدون استخدام — أول اتصال بعد النوم ياخد ~٣٠ ثانية.

## 5) المطلوب من أنس
- الوصول لحساب Render (إيميل/باسورد أو API key)، أو حساب مجاني جديد + API key من Settings → API Keys.
- تأكيد إنه عايز السيرفر شغال ٢٤/٧ (مدفوع) ولا الخطة المجانية (بينام).

## ملاحظات تقنية
- اللعبة بتستخدم `WebSocketMultiplayerPeer` (TCP/WS) عشان تعدّي من أي استضافة HTTP بدون UDP.
- السيرفر هو المرجع: بيحسب البوتات والزون والضرر، والعملاء بيبعتوا حركتهم وضرباتهم.
- رقم إصدار البروتوكول لازم يتطابق بين الـAPK والسيرفر (نفس نسخة المشروع).
