Stalker TV - نسخة الكمبيوتر (نفس تطبيق التلفزيون بنفس المميزات)
==============================================================

التشغيل
  ويندوز : دبل كليك على Start-StalkerTV.bat      (يحتاج Python 3 مثبّت)
  لينكس/ماك : ./start.sh
  يفتح التطبيق في تبويب جديد في المتصفح الافتراضي (http://127.0.0.1:8765). سيب نافذة الكونسول مفتوحة.
  لإغلاق البرنامج اقفل التبويب (يقفل السيرفر بعد دقيقتين) أو اقفل نافذة الكونسول.
  حساباتك بتتحفظ في المتصفح نفسه، فافتحه دايماً من نفس المتصفح.
  اختياري: التشغيل كنافذة مستقلة بدون شريط المتصفح: python StalkerTV.py --app

تشغيل القنوات والأفلام بكل الصيغ (موصى به)
  أول تشغيل على ويندوز بيسألك "Download it now? [Y/n]" اضغط Y وهو ينزّل ffmpeg لوحده (مرة واحدة).
  لو عايز تنزّله بنفسك أو فشل التحميل:
  حمّل ffmpeg (نسخة essentials) من https://www.gyan.dev/ffmpeg/builds/
  وانسخ الملفين ffmpeg.exe و ffprobe.exe إلى مجلد "ffmpeg" بجانب هذا الملف.
  بدونهما: يشتغل أي ملف mp4 / webm فقط، والبث المباشر (HLS / TS) لن يعمل.
  بالفيديو يتم نسخ الصورة كما هي بدون إعادة ترميز، والصوت يتحول AAC عند الحاجة.

محرك التشغيل: VLC أو ffmpeg (الإعدادات ← محرك التشغيل)
  VLC (الافتراضي): VLC مدمج مع البرنامج نفسه (فولدر vlc جنب StalkerTV.exe)، مش محتاج تثبّت حاجة.
     الصورة بتظهر جوه نافذة التطبيق نفسها، والريموت/الكيبورد شغالين زي ما هما (القائمة، المعلومات، التقديم، القناة اللي بعدها).
     الترجمة اللي جوه الملف بيرسمها VLC بنفسه بدون تأخير (العربي أولاً لو موجود). اختيار الترجمة والصوت من القائمة (الزر الأصفر / Y).
     G / H = تقديم / تأخير الترجمة ربع ثانية.
  ffmpeg: المشغل القديم داخل التطبيق، وهو اللي بيدعم ترجمة الترجمة لأي لغة. G / H = تقديم / تأخير الترجمة نص ثانية.
  VLC (نافذة منفصلة): نفس VLC بس في نافذة ملء الشاشة لوحدها (لو VLC جوه النافذة مش ظاهر عندك). Esc = رجوع.

السرعة (3.7.0)
  قائمة القنوات لكل حساب بتتحفظ، فبتظهر على طول المرة الجاية وبتتحدّث لوحدها في الخلفية (كل ربع ساعة بالكتير؛ الزر الأزرق في القائمة = تحميل كامل من السيرفر).
  ضغط CH+/CH- بسرعة بيفتح القناة اللي وقفت عندها بس. القناة اللي البث بتاعها يقع أو يقف بتعيد الاتصال لوحدها (3 محاولات).
  الإعدادات ← "ابدأ بآخر قناة" ، والإعدادات ← "📊 تشخيص الأداء" (أوقات الفتح، التقطيع، إعادة الاتصال، الكاش، طلبات السيرفر).

3.8.0
  قوائم M3U / M3U8: رابط أو ملف من الجهاز. على الحساب: الزرار الأصفر = خيارات (اختبار، تحديث القائمة، تعديل، افتراضي، حذف).
  الإعدادات ← النسخ الاحتياطي: حفظ واسترجاع كل حاجة في ملف (ممكن بباسورد) — بيتحفظ في Downloads\StalkerTV.
  فيه كمان برنامج تثبيت StalkerTV-PC-Setup.exe (من غير صلاحيات أدمن) بدل الـ zip لو حابب.

الإضافة من الموبايل
  شاشة الحسابات ← "إضافة من الهاتف": الكود بيفتح صفحة صغيرة على الموبايل (GitHub Pages) بتشفّر الحساب بمفتاح خاص بالجهاز،
  والرسالة المتشفرة بتتكتب في phone.txt (مستودع Abdozakaria222/stalkeriptv، فرع phone) — بتظهر في البرنامج خلال 15 ثانية تقريباً.
  بتوكن GitHub اختياري (من الصفحة نفسها) الإرسال بيبقى بضغطة واحدة؛ من غيره الصفحة بتشفّر وتنسخ وانت بتلصق في الملف.
  التشفير محتاج GitHub Pages متفعّل مرة واحدة: Settings ← Pages ← Branch: main و /docs.
  تقدر ترجع لـ ntfy من الإعدادات ← "الإرسال من الموبايل عن طريق".

ترجمة من الإنترنت (OpenSubtitles)
  للأفلام والحلقات اللي ملهاش ترجمة: الإعدادات ← الترجمة ← ترجمة من الإنترنت، واكتب مفتاح API المجاني
  (سجّل في opensubtitles.com ← API Consumers ← New Consumer). حساب مجاني اختياري يخلي التحميلات 20 في اليوم بدل 5.
  من القائمة (Y) أثناء الفيلم: "دوّر على ترجمة من الإنترنت" واختار. العربي بيظهر زي ما هو، والإنجليزي بيتترجم.
  مع VLC جوه النافذة السطر بيترسم بـ VLC نفسه، ومع ffmpeg بيترسم فوق الصورة. الترجمة اللي تختارها بتتحفظ للفيلم ده.
  الشاشة الرئيسية بتعرض تاريخ انتهاء الاشتراك والأيام الباقية، والقائمة فيها "معلومات البث" (الدقة، الكوديك، السرعة...).

الأزرار على الكيبورد
  الأسهم / Enter = تنقل واختيار      Esc أو Backspace = رجوع
  R G Y B أو F1 F2 F3 F4 = الأزرار الملونة (أحمر مفضلة / أصفر القائمة)
  I = معلومات      PageUp / PageDown = تغيير القناة      0-9 = رقم القناة
  Space أو P = تشغيل/إيقاف      F أو F11 = ملء الشاشة

ملاحظات
  - حساباتك وإعداداتك تتحفظ داخل مجلد profile بجانب البرنامج.
  - الاتصال بالسيرفرات يتم عبر السيرفر المحلي (127.0.0.1:8765) فلا يلزم أي Relay.

ملف exe واحد
  شغّل Build-EXE.bat مرة واحدة (يحتاج Python وإنترنت) فيطلع StalkerTV.exe في نفس المجلد.
  بعدها استخدم StalkerTV.exe بدل Start-StalkerTV.bat، وخلّي مجلد ffmpeg بجانبه.

Keys: F11 = full screen, A = change picture fit (auto / stretch / zoom / 16:9 / 4:3 / 21:9). Same choice is in Settings and in the player menu.

3.8.1: shared code from the Samsung TV fix for jumping in movies; nothing changes in how the PC app plays.
3.8.2: posters and logos: provider addresses like //host/x.jpg or /images/x.jpg are fixed, and a picture that fails over
https is tried over http before the letter is shown.
3.8.3: posters are read from every field providers use; when a list has none, the visible titles take it from their details.
3.8.4: pictures load a few at a time per server with an 8 s limit; a server that never answers is skipped.
3.8.5: shared code from the TV screen-fit fix; nothing changes on the PC.
3.8.6: pictures from a picture server that does not answer come through wsrv.nl, a free image cache (it gets only the
picture's address, never your account server or login); Settings can turn it off.
3.9.0: posters by title: when a movie or series has no picture, or its picture server does not answer, the poster is looked up by
name and year (Cinemeta, TVmaze, Wikipedia; TMDB with your own free key). Only the name and year are sent; Settings can turn it off.
3.9.1: a moving background on a movie's or series' page: its wide pictures one after another. Settings -> "Title page background"
can also show silent scenes from the film itself (they use data and one of the subscription's connections) or the still picture.
3.10.0: looks: Settings -> "Look of the app" (شكل البرنامج): Original (default), Night, Bars, Poster. Applied at once; accounts and
favorites stay.
3.11.0: three more looks: Glass, Marble, Silk. Seven to choose from, with a large picture of each on that page.
3.11.1: shared code from a TV fix (the looks' backgrounds were hidden behind the player on Samsung TVs).
3.11.2: shared code from a TV fix (4K channels in full screen on Samsung TVs).
3.11.3: everything of the TV version, checked on a running Windows. The small picture follows the look (round corners in Glass). Silent scenes
from the film play behind a title's page by default (Settings -> "Title page background" can change it). "Restore a backup" stands on the first
screen of a new install.
