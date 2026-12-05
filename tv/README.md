# Stalker TV — Samsung Tizen (.wgt)

نفس كود التطبيق اللي على التلفزيون (Stalker / Xtream). الملفات المشتركة في `js/` و `css/` هي نفسها الموجودة في نسخة
الأندرويد (`app/src/main/assets/www`) ونسخة الكمبيوتر (`pc/app`)، فأي تعديل هنا لازم يتنسخ للاتنين.

## البناء

| | |
|---|---|
| المتطلبات | Node.js + `npm i -g esbuild acorn` + `zip` |
| الأمر | `bash tv/build-wgt.sh` |
| الناتج | `tv/dist/StalkerTV-<version>.wgt` (الإصدار من `config.xml`) |

السكريبت بيعمل الآتي:
1. يتأكد إن كل ملف JS مكتوب بـ **ES5 بس**، وده عن طريق `tools/es5check.js` (acorn, ecmaVersion 5).
2. يجمّع الملفات بنفس الترتيب والإعدادات بتاعة كل إصدار فات:
   - `app qr subs media extras osubs epg` ← `js/all.js` بـ esbuild `--minify --target=es5`.
   - `style luxe` ← `css/all.css` بـ `--target=chrome56`.
3. يعمل الـ wgt بنفس شكل 3.x بالظبط: `config.xml index.html icon.png css/all.css js/all.js`.

GitHub بيبني الـ wgt لوحده مع أي تعديل في `tv/` (Actions ← *Build TV*)، وبيحطه في فرع `tv-build`.

الملف **مش موقّع**، زي كل الإصدارات اللي فاتت. وقّعه بشهادة سامسونج بتاعتك قبل التثبيت:
- من Tizen Studio،
- أو بالأمر: `tizen package -t wgt -s <profile> -- StalkerTV-3.7.0.wgt`

وبعدها ثبّته بـ `sdb install` أو `tizen install`.

`id` التطبيق ثابت (`StalkerTv1.StalkerTV`)، فالتحديث بيتسطّب فوق القديم والحسابات والإعدادات بتفضل زي ما هي.

## config.xml (اتراجع ومتغيّرش)
- `required_version="4.0"` ← بيشتغل على Tizen 4.0 لحد 5.5 وأحدث (التلفزيون المستهدف: UA43TU7000، Tizen 5.5).
- الصلاحيات:
  - `internet` لكل الاتصالات.
  - `tv.inputdevice` لأزرار الألوان والأرقام و CH±.
  - AVPlay مش محتاج صلاحية خاصة.
- `<access origin="*" subpaths="true"/>` ← أي سيرفر IPTV على أي دومين. مفيش CSP خاص، وده نفس اللي شغّال على الشاشة من أول إصدار.
- `background-support="disable"` ← لما تخرج من التطبيق، البث المباشر بيتقفل وبيتفتح تاني بلينك جديد لما ترجع.

## الاختبار من غير تلفزيون (`tv/test`)
- `avplay-sim.js`:
  - محاكي لـ `webapis.avplay` ماشي بقواعد الحالات بتاعة سامسونج، وبيرمي خطأ مع أي نداء في حالة غلط.
  - وبيطبّق شرط «البافر 4 ثواني على الأقل».
- `mock-server.js`: سيرفر Stalker و Xtream وهمي فيه تأخير شبكة.
- `run.js`: سيناريوهات Playwright، والقياس بيتعمل من بره التطبيق، فنفس الاختبار ينفع لأي نسخة:

```
node tv/test/run.js <مجلد نسخة مفكوكة> after out.json
```

الأرقام دي للمقارنة بين النسخ وبعضها، **مش أرقام التلفزيون**. الأرقام الحقيقية بتطلع من شاشة
«الإعدادات ← 📊 تشخيص الأداء» على الشاشة نفسها.
