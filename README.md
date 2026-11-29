# Төлөвлөгөө

Хийх ажлаа хугацаатай нь төлөвлөж (жишээ нь „11/30 18:00 хүртэл” эсвэл „14:00–16:00 хичээлд суух”), дуусмагц чагтладаг апп. Өдөр бүр 08:00–22:00 хооронд 2 цаг тутамд сануулга (push notification) ирүүлнэ.

## Бүтэц

```
public/                  ← сайт (index.html, sw.js, icon, manifest)
netlify/functions/
  vapid.mjs              ← GET  /api/vapid       нийтийн түлхүүр
  subscribe.mjs          ← POST /api/subscribe   утасны бүртгэл хадгалах
  test-push.mjs          ← POST /api/test-push   "Туршиж үзэх" товч
  remind.mjs             ← 2 цаг тутмын scheduled function
netlify/lib/push.mjs     ← VAPID + Web Push (нэмэлт сангүй, node:crypto)
netlify.toml, package.json
```

- VAPID түлхүүрийг анх удаа хэрэг болоход автоматаар үүсгээд Netlify Blobs-д хадгална. Environment variable тохируулах шаардлагагүй.
- Сервер хоосон push илгээнэ. Мэдэгдлийн текстийг утсан дээрх service worker таны ажлуудаас (IndexedDB) өөрөө бүтээнэ. Тиймээс ажлууд чинь сервер рүү очихгүй.

## Deploy хийх (GitHub → Netlify)

Чирж тавих (drag & drop) deploy-д функц ажиллахгүй тул GitHub ашиглана.

1. GitHub дээр шинэ repo үүсгээд энэ фолдерыг push хийнэ:
   ```bash
   git init && git add . && git commit -m "Төлөвлөгөө"
   git branch -M main
   git remote add origin https://github.com/<нэр>/tolovlogoo.git
   git push -u origin main
   ```
2. Netlify → **Add new project → Import an existing project → GitHub** → repo-гоо сонгоно. Тохиргоо `netlify.toml`-оос автоматаар уншигдана → **Deploy**.
   - Хуучин (drag & drop) сайтаа хэвээр ашиглах бол: тэр сайтынхаа **Project configuration → Build & deploy → Link repository** хэсгээс repo-гоо холбоно. Ингэвэл линк чинь өөрчлөгдөхгүй.
3. Deploy дууссаны дараа **Functions** хэсэгт `remind` (Scheduled), `vapid`, `subscribe`, `test-push` гэсэн функцүүд харагдах ёстой.

## Утсан дээр асаах

- **iPhone (iOS 16.4+):** Safari-аар сайтаа нээх → Share → **Add to Home Screen** → нүүр дэлгэцэн дээрх аппаас нээх → баруун дээд буланд байгаа хонх товч → **Асаах** → Allow. (iPhone дээр мэдэгдэл зөвхөн нүүр дэлгэцэнд нэмсэн аппад ажиллана.)
- **Android (Chrome):** сайтаа нээх → хонх → **Асаах** → Allow. (Нүүр дэлгэцэнд нэмбэл илүү найдвартай.)
- **Туршиж үзэх** товчоор шууд нэг мэдэгдэл авч шалгана.

## Хуваарь өөрчлөх

`netlify/functions/remind.mjs` доторх `schedule` нь **UTC** цагаар бичигддэг (Улаанбаатар = UTC+8):

| Хүсэж буй хуваарь | schedule |
|---|---|
| 08:00–22:00, 2 цаг тутам (одоогийнх) | `0 0-14/2 * * *` |
| 08:00–22:00, 1 цаг тутам | `0 0-14 * * *` |
| Өдөр шөнөгүй 2 цаг тутам | `0 */2 * * *` |
| 09:00–21:00, 3 цаг тутам | `0 1-13/3 * * *` |

Өөрчлөөд push хийхэд Netlify өөрөө дахин deploy хийнэ. Аппын тохиргооны цонхонд харагдах „дараагийн сануулга"-ын цаг `index.html` доторх `nextRemind()` функцээс тооцогддог тул хуваарь солибол тэр функцийг ч мөн адил засна.

## Анхаарах

- Ажлууд тухайн утасны browser-т хадгалагддаг. Олон төхөөрөмжийн хооронд синк хийгдэхгүй.
- Scheduled function-ийн цаг заримдаа нэг минут хүртэл хойшилж ажиллана.
