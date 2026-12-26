/* Stalker TV — media layer: hub, movies, series, favorites, detail, VOD player, quality menu, settings */
(function () {
'use strict';
var T = window.__tv;
var $ = T.$, el = T.el, esc = T.esc, t = T.t, Store = T.Store, S = T.S, Nav = T.Nav, Player = T.Player, Prefs = T.Prefs, go = T.go, toast = T.toast, Quality = T.Quality, em = T.em;
function look() { return T.Skin && T.Skin.on() ? T.Skin : null; }                             // one of the other looks (js/skins.js), or null for the classic one

/* ======================================================================
 * strings
 * ==================================================================== */
var AR = {
  hubLive: 'القنوات المباشرة', hubMovies: 'الأفلام', hubSeries: 'المسلسلات', hubFavs: 'المفضلة', continueW: 'تابع المشاهدة', settingsT: 'الإعدادات', switchAcc: 'تغيير الحساب',
  added: 'أُضيف حديثاً', allMovies: 'كل الأفلام', allSeries: 'كل المسلسلات', seenW: 'شوهدت مؤخراً', sortAdded: 'الترتيب: حسب الإضافة', sortName: 'الترتيب: أبجدي', sortFav: 'المفضلة', libPh: 'بحث', results: 'نتائج البحث', loadingMovies: 'جاري تحميل الأفلام…', loadingSeries: 'جاري تحميل المسلسلات…', empty: 'لا يوجد شيء هنا',
  resume: 'استكمال', restart: 'من البداية', addFav: 'أضف للمفضلة', inFav: 'في المفضلة', season: 'الموسم', episode: 'الحلقة', cast: 'الأبطال', director: 'الإخراج', min: 'د',
  nextEp: 'الحلقة التالية', prevEp: 'الحلقة السابقة', quality: 'الجودة', audio: 'الصوت', auto: 'تلقائي', menuTitle: 'خيارات التشغيل', onlyOne: 'هذا البث له جودة واحدة',
  autoNext: 'تشغيل الحلقة التالية تلقائياً', resumePlay: 'استكمال من حيث توقفت', fastStart: 'بدء سريع للبث', clearHist: 'مسح سجل المشاهدة', histCleared: 'تم مسح السجل',
  defQuality: 'الجودة الافتراضية', ui: 'الواجهة', playback: 'التشغيل', conn: 'الاتصال', accountT: 'الحساب', on: 'مفعّل', off: 'متوقف', lang2: 'اللغة',
  aspect: 'ملاءمة الشاشة', aspFit: 'ملاءمة (من غير قص ولا تمديد)', aspAuto: 'تلقائي من التلفزيون', aspFill: 'تمديد لملء الشاشة', aspZoom: 'تكبير (قص الأطراف)',
  aspTvNote: 'مشغّل سامسونج مبيقدرش يقص الصورة، فمفيش «تكبير» على الشاشة. «تمديد» بيملا الشاشة، و16:9 و4:3 و21:9 بيثبّتوا شكل الصورة.',
  imgProxy: 'الصور عن طريق wsrv.nl لو السيرفر بطيء', imgProxyNote: 'لو سيرفر صور المزوّد مش بيرد على الشاشة، الصورة بتتجاب عن طريق wsrv.nl: خدمة مجانية بتجيب الصورة وتصغّرها وتخزّنها. بيوصلها لينك الصورة بس، من غير بيانات حسابك.',
  bigH: 'لو صورة الـ 4K مقصوصة أو صغيرة', bigWay: 'طريقة تانية للعرض (%1 من %2)', dgDisp: 'العرض (المقاس · الطريقة · الفيديو)', dgDispD: 'مكان الصورة وطريقة عرضها ومقاس الفيديو لآخر قناة أو فيلم. الرقم في الآخر (1/5) هو طريقة الصورة الصغيرة، وبتتغير من القائمة بزرار \u200e▶❚❚\u200e. أما 4K 1/4 فطريقة ملء الشاشة، وبتتغير من خيارات التشغيل.', asp169: 'عرض 16:9', asp43: 'عرض 4:3', asp219: 'عرض 21:9', aspNote: 'يغيّر طريقة عرض الصورة لتناسب شاشتك: تمديد يملأ الشاشة، وتكبير يقصّ الأطراف بدون أشرطة سوداء.', perf: 'وضع الأداء (أسرع)', perfNote: 'يوقف الحركات والانتقالات لتنقّل فوري، ويُنصح به في التلفزيونات الضعيفة.', qualNote: 'تنطبق الجودة على بثوث HLS فقط، أما باقي الصيغ فلها جودة واحدة.', engine: 'محرك التشغيل', engAuto: 'تلقائي', aEngineNote: 'VLC: مدمج في التطبيق، بيشغّل أي صيغة والترجمة بتظهر منه مباشرة. ExoPlayer: المشغل السابق (يدعم ترجمة الترجمة لأي لغة). لو VLC ماقدرش يفتح قناة، التطبيق بيحوّل لـ ExoPlayer لوحده.', engBuilt: 'المدمج', engVlcWin: 'VLC (نافذة منفصلة)', pcPlayerNote: 'VLC: مدمج في البرنامج، يشغّل جوه نفس النافذة والترجمة بتطلع منه بدون تأخير. ffmpeg: المشغل القديم (يدعم ترجمة الترجمة لأي لغة). VLC (نافذة منفصلة): لو VLC جوه النافذة مش ظاهر.', engineNote: 'AVPlay (الافتراضي): الأسرع والترجمة المدمجة تعمل. تلقائي/HTML5: قد يكون التقديم أسلس لكن الترجمة المدمجة في الملف لا تظهر على التلفزيون.', fastNote: 'يقلل زمن الانتظار قبل ظهور الصورة، وقد يزيد التقطيع على الإنترنت الضعيف.',
  vpnT: 'VPN / تجاوز الحجب', vpnMode: 'وضع الـ VPN', vpnOff: 'إيقاف', vpnAuto: 'تلقائي (عند الحجب فقط)', vpnAlways: 'دائماً (كل الاتصالات)', vpnVideo: 'تمرير الفيديو عبر الـ VPN', vpnAddr: 'عنوان خادم الـ VPN (الريلاي)', vpnTest: 'اختبار الاتصال', vpnNone: 'غير مضبوط', vpnWait: 'جاري الاختبار…', vpnOkT: 'يعمل ✓', vpnBadT: 'لا يرد ✗', vpnModeNote: 'تلقائي: يتصل مباشرة، ولو اتحجب يحوّل للخادم. دائماً: كل الطلبات (القنوات والأفلام والدليل والترجمة) تمر عبر الخادم.', vpnVideoNote: 'يمرّر البث نفسه عبر الخادم لتجاوز حجب الهوست. يحتاج خادماً سريعاً، وقد يبطّئ البث.', vpnAddrNote: 'عنوان جهاز على شبكتك أو سيرفر خارجي شغّال عليه relay.js، مثل http://192.168.1.10:8787', vpnAbout: 'تلفزيون سامسونج لا يسمح بتشغيل VPN حقيقي على الجهاز، فالتطبيق يمرّر اتصالاته عبر خادم وسيط (ريلاي) تشغّله على جهاز/سيرفر داخل VPN أو في بلد آخر، فيتجاوز الحجب.', chWord: 'قناة', movWord: 'فيلم', serWord: 'مسلسل', catWord: 'قسم', itemsWord: 'عنصر', editAcc: 'تعديل الحساب الحالي', relayRow: 'إعداد الريلاي',
  hintRows: 'للتفاصيل', hintSeek: 'تقديم / ترجيع', hintPause: 'إيقاف مؤقت', hintMenu: 'الجودة والصوت', playingNext: 'الحلقة التالية…', changed: 'الجودة', retryHint: 'تعذّر التشغيل. جرّب جودة أخرى (▲) أو ارجع.',
  tools: 'أدوات', streamInfo: 'معلومات البث', siEngine: 'المشغّل', siVideo: 'الصورة', siAudio: 'الصوت', siRate: 'سرعة البث', siBuf: 'المخزّن مقدماً', siDrop: 'إطارات ضايعة', siOf: 'من', siServer: 'السيرفر', siKind: 'النوع', siLive: 'بث مباشر', siVod: 'فيلم / حلقة', siCh: 'قناة', siSec: 'ث', siClose: 'أي زرار للإغلاق',
  subT: 'الاشتراك', subUntil: 'حتى', subLeft: 'باقي', subDays: 'يوم', subToday: 'بينتهي النهارده', subEnded: 'منتهي', subUnlimited: 'غير محدود', subDev: 'أجهزة', subTrial: 'تجريبي', subWarn: 'الاشتراك هينتهي خلال',
  hello: 'أهلاً بك', q1080: '1080p', watched: 'تمت المشاهدة', sNum: 'م', eNum: 'ح',
  startLast: 'ابدأ بآخر قناة', startLastNote: 'التطبيق يفتح على آخر حساب وآخر قناة على طول. القائمة تظهر من المحفوظ على الشاشة وتتحدّث لوحدها في الخلفية.',
  dgT: 'تشخيص الأداء', dgNote: 'أرقام من الشاشة نفسها: سرعة فتح القنوات، التقطيع، إعادة الاتصال، الكاش ومدة طلبات السيرفر. مفيهاش لينكات ولا باسوردات ولا MAC.',
  dgBoot: 'من فتح التطبيق لأول صورة', dgLast: 'آخر قناة: لحد أول صورة', dgSteps: 'اللينك / التحضير / الصورة', dgProto: 'نوع البث', dgBufP: 'البافر (بداية / بعد التقطيع)', dgBuf: 'التقطيع',
  dgRc: 'إعادة الاتصال', dgTunes: 'قنوات اتفتحت / بث اتفتح', dgList: 'قائمة القنوات', dgFrom: 'القائمة جت من', dgLoad: 'وقت تحميلها · عدد القنوات', dgRev: 'تحديث القائمة في الخلفية', dgRevNote: '✓ = مفيش تغيير عند السيرفر،  ↻ = القائمة اتحدّثت (عدد القنوات)،  ✗ = السيرفر مردّش', dgCache: 'الكاش (محفوظ / سيرفر)', dgReq: 'آخر طلبات السيرفر',
  dgMem: 'الذاكرة', dgErr: 'آخر الأخطاء', dgReset: 'تصفير العدادات', dgCacheW: 'المحفوظ', dgSrvW: 'السيرفر', dgLinks: 'لينكات', dgEpgW: 'الدليل', dgListW: 'القائمة',
  siOpen: 'وقت الفتح', siProto: 'نوع البث', siStall: 'التقطيع', siRc: 'إعادة الاتصال',
  seekGo: 'جاري الانتقال لـ', seekSlow: 'السيرفر بطيء في الرد على التقديم…', seekBack: 'تقدر تضغط Back للرجوع، والريموت شغال عادي',
  dgSeek: 'التقديم في الأفلام (عدد · آخر · أطول)', dgWait: 'أوامر استنت التقديم يخلص',
  dgImg: 'الصور: اتحملت · ببديل · فشلت', dgImgLast: 'آخر صورة فشلت من',
  dgImgD: 'صور الأفلام والمسلسلات والقنوات من أول ما التطبيق اتفتح. البديل: الصورة فشلت بلينكها واتحملت بـ http أو https أو wsrv.nl. ⧗: السيرفر مردّش. ⟲: كروت اتسأل عنها في تفاصيل الفيلم.',
  dgPicSec: 'الصور', dgByName: 'بوسترات بالاسم: ظهرت · اتلقت / اتدوّر عليها', dgByNameD: 'أفلام ومسلسلات مالهاش صورة أو سيرفر صورها مش بيرد، فالبرنامج دوّر على البوستر باسمها وسنتها، ومن أنهي موقع اتلقى. ⧗: مواقع مردّتش.',
  dgProbe: 'فحص %1', dgProbeD: 'سيرفر الصور ده مردّش على الشاشة، فالبرنامج بيسأله تاني في الخلفية: عنوانه في الـ DNS، وبيطلب منه صورة بـ https وبعدها http لحد 45 ثانية. ✓ جت، ⧗ مردّش، ✗ الاتصال اترفض، HTTP: رد بغلط.',
  posters: 'البوسترات بالاسم لو المزوّد مبعتهاش', postersNote: 'لو الفيلم مالوش صورة، أو سيرفر الصور مش بيرد، البرنامج بيدوّر على البوستر باسم الفيلم وسنته في Cinemeta وTVmaze.com وويكيبيديا (وTMDB لو كتبت مفتاحك). بيتبعت الاسم والسنة بس.',
  tmdbRow: 'مفتاح TMDB (اختياري)', tmdbNone: 'من غير مفتاح', tmdbNote: 'بيجيب بوسترات أكتر، خصوصاً للأفلام والمسلسلات العربي. المفتاح مجاني من themoviedb.org.', tmdbKey: 'مفتاح TMDB', tmdbBad: 'المفتاح مش صح', tmdbOk: 'المفتاح شغال',
  tmdbHelp: 'اعمل حساب مجاني على themoviedb.org\u200f، وبعدها من Settings افتح API واطلب مفتاح، وانسخ الـ API Key واكتبه هنا (تقدر تبعته من الموبايل بالكود).\u200f This product uses the TMDB API but is not endorsed or certified by TMDB.',
  scenes: 'خلفية صفحة الفيلم', scVideo: 'لقطات من الفيلم', scPics: 'صور متحركة', scOffV: 'صورة ثابتة',
  scenesNote: 'لقطات من الفيلم نفسه (أو أول حلقة) بتشتغل ورا الصفحة من غير صوت حوالي 40 ثانية، وبتسحب من النت ومن أجهزة الاشتراك وهي شغالة. لو الاشتراك مشغول أو الفيلم 4K بتظهر صور بدلها.',
  scOff: 'لقطات الفيلم في الخلفية تعّبت الشاشة مرتين، فاتحوّلت لصور. تقدر ترجّعها من الإعدادات.',
  scNone: 'لقطات الفيلم مش بتشتغل على الشاشة دي، فالخلفية بقت صور متحركة. تقدر تجربها تاني من الإعدادات.',
  dgSc: 'خلفية صفحة الفيلم', dgScD: 'أفلام لقطاتها اشتغلت ✓ · فشلت ✗ · الوقت لحد أول لقطة · أطول وقت أخده إيقافها ■ · آخر سبب إنها مظهرتش.',
  dgPics: 'أفلام ومسلسلات جاية بلينك صورة', dgPicEmpty: 'حقول الصورة في اللي من غير صورة',
  dgHostD: 'لكل سيرفر صور: اتحملت ✓ · مردّتش في الوقت ⧗ · رفضت ✗ · اتخطّت لأنه مردّش ⤼ · متوسط الوقت. والاتصال بالسيرفر مباشر ولا عن طريق الريلاي.',
  dgRoute: 'الاتصال بسيرفر الحساب', dgRelay: 'عن طريق الريلاي', dgDirect: 'مباشر', dgNoRelay: 'مفيش ريلاي متظبط',
  dgPicsD: 'من القوايم اللي اتفتحت من أول ما التطبيق اتفتح. لو الرقم صفر، السيرفر مش باعت لينك صورة في القايمة؛ التطبيق بيجيبها من تفاصيل الفيلم.'
};
var EN = {
  hubLive: 'Live TV', hubMovies: 'Movies', hubSeries: 'Series', hubFavs: 'Favorites', continueW: 'Continue watching', settingsT: 'Settings', switchAcc: 'Switch account',
  added: 'Recently added', allMovies: 'All movies', allSeries: 'All series', seenW: 'Recently watched', sortAdded: 'Sort: date added', sortName: 'Sort: A–Z', sortFav: 'Favorites', libPh: 'Search', results: 'Search results', loadingMovies: 'Loading movies…', loadingSeries: 'Loading series…', empty: 'Nothing here',
  resume: 'Resume', restart: 'From start', addFav: 'Add to favorites', inFav: 'In favorites', season: 'Season', episode: 'Episode', cast: 'Cast', director: 'Director', min: 'min',
  nextEp: 'Next episode', prevEp: 'Previous episode', quality: 'Quality', audio: 'Audio', auto: 'Auto', menuTitle: 'Playback options', onlyOne: 'This stream has a single quality',
  autoNext: 'Autoplay next episode', resumePlay: 'Resume where you stopped', fastStart: 'Fast start', clearHist: 'Clear watch history', histCleared: 'History cleared',
  defQuality: 'Default quality', ui: 'Interface', playback: 'Playback', conn: 'Connection', accountT: 'Account', on: 'On', off: 'Off', lang2: 'Language',
  aspect: 'Screen fit', aspFit: 'Fit (no crop, no stretch)', aspAuto: 'Auto (by the TV)', aspFill: 'Stretch to fill', aspZoom: 'Zoom (crop edges)',
  aspTvNote: 'Samsung\'s player cannot crop the picture, so there is no "zoom" on the TV. "Stretch" fills the screen; 16:9, 4:3 and 21:9 fix the shape.',
  imgProxy: 'Pictures through wsrv.nl when the server is slow', imgProxyNote: 'When the provider\'s picture server does not answer the TV, the picture comes through wsrv.nl, a free service that fetches it, makes it smaller and caches it. It only gets the picture\'s address, never your account details.',
  bigH: 'If a 4K picture is cut or small', bigWay: 'Another way to show it (%1 of %2)', dgDisp: 'Display (size · mode · video)', dgDispD: 'Position and mode of the picture and the size of the video, for the last channel or film. The number at the end (1/5) is the way the small picture is placed; the ▶❚❚ key on the channel list changes it. 4K 1/4 is the way in full screen; the playback options change it.', asp169: 'Force 16:9', asp43: 'Force 4:3', asp219: 'Force 21:9', aspNote: 'Changes how the picture fits your screen: stretch fills it, zoom crops the edges with no black bars.', perf: 'Performance mode (faster)', perfNote: 'Turns off animations and transitions for instant navigation; recommended on weaker TVs.', qualNote: 'Quality applies to HLS streams only; other formats have a single quality.', engine: 'Playback engine', engAuto: 'Auto', aEngineNote: 'VLC: built into the app, plays any format and draws the subtitles itself. ExoPlayer: the previous engine (supports translating subtitles). If VLC cannot open a stream the app switches to ExoPlayer by itself.', engBuilt: 'Built-in', engVlcWin: 'VLC (separate window)', pcPlayerNote: 'VLC: built into the app, plays inside this window with its own subtitles (no delay). ffmpeg: the previous engine (supports translating subtitles). VLC (separate window): if VLC inside the window does not show.', engineNote: 'AVPlay (default): fastest, and embedded subtitles work. Auto/HTML5: seeking may be smoother, but subtitles embedded in the file will not show on the TV.', fastNote: 'Shortens the wait before the picture appears; may stutter on slow internet.',
  vpnT: 'VPN / bypass blocking', vpnMode: 'VPN mode', vpnOff: 'Off', vpnAuto: 'Auto (only when blocked)', vpnAlways: 'Always (all connections)', vpnVideo: 'Send video through the VPN', vpnAddr: 'VPN server address (relay)', vpnTest: 'Test connection', vpnNone: 'Not set', vpnWait: 'Testing…', vpnOkT: 'Working ✓', vpnBadT: 'No reply ✗', vpnModeNote: 'Auto: connects directly and switches to the server if blocked. Always: every request (channels, movies, guide, subtitles) goes through the server.', vpnVideoNote: 'Sends the stream itself through the server to bypass host blocking. Needs a fast server and may slow playback.', vpnAddrNote: 'Address of a device on your network or an outside server running relay.js, e.g. http://192.168.1.10:8787', vpnAbout: 'Samsung TVs do not allow a real VPN on the device, so the app sends its connections through a relay server that you run on a device/server behind a VPN or in another country, which bypasses the blocking.', chWord: 'channels', movWord: 'movies', serWord: 'series', catWord: 'categories', itemsWord: 'items', editAcc: 'Edit current account', relayRow: 'Relay setup',
  hintRows: 'Details', hintSeek: 'Seek', hintPause: 'Pause', hintMenu: 'Quality & audio', playingNext: 'Next episode…', changed: 'Quality', retryHint: 'Could not play. Try another quality (▲) or go back.',
  tools: 'Tools', streamInfo: 'Stream info', siEngine: 'Player', siVideo: 'Video', siAudio: 'Audio', siRate: 'Bitrate', siBuf: 'Buffered ahead', siDrop: 'Dropped frames', siOf: 'of', siServer: 'Server', siKind: 'Type', siLive: 'Live', siVod: 'Movie / episode', siCh: 'ch', siSec: 's', siClose: 'any key to close',
  subT: 'Subscription', subUntil: 'until', subLeft: '', subDays: 'days left', subToday: 'ends today', subEnded: 'expired', subUnlimited: 'unlimited', subDev: 'devices', subTrial: 'trial', subWarn: 'Subscription ends in',
  hello: 'Welcome', q1080: '1080p', watched: 'Watched', sNum: 'S', eNum: 'E',
  startLast: 'Start with the last channel', startLastNote: 'The app opens straight on the last account and its last channel. The list comes from the TV\'s saved copy and refreshes itself in the background.',
  dgT: 'Performance diagnostics', dgNote: 'Numbers from this TV: channel opening speed, stalls, reconnects, cache and server request times. No links, passwords or MAC are shown.',
  dgBoot: 'App start to first picture', dgLast: 'Last channel: to first picture', dgSteps: 'Link / prepare / picture', dgProto: 'Stream type', dgBufP: 'Buffer (start / after a stall)', dgBuf: 'Stalls',
  dgRc: 'Reconnects', dgTunes: 'Channels tuned / streams opened', dgList: 'Channel list', dgFrom: 'List came from', dgLoad: 'Load time · channels', dgRev: 'Background list refresh', dgRevNote: '✓ = no change on the server,  ↻ = list updated (channels),  ✗ = no reply', dgCache: 'Cache (saved / server)', dgReq: 'Last server requests',
  dgMem: 'Memory', dgErr: 'Last errors', dgReset: 'Reset counters', dgCacheW: 'saved', dgSrvW: 'server', dgLinks: 'links', dgEpgW: 'guide', dgListW: 'list',
  siOpen: 'Opened in', siProto: 'Stream type', siStall: 'Stalls', siRc: 'Reconnects',
  seekGo: 'Going to', seekSlow: 'The server is slow to answer the jump…', seekBack: 'You can press Back to leave; the remote keeps working',
  dgSeek: 'Movie jumps (count · last · longest)', dgWait: 'Commands that waited for a jump',
  dgImg: 'Pictures: loaded · alternate · failed', dgImgLast: 'Last failed picture from',
  dgImgD: 'Movie, series and channel pictures since the app started. Alternate: it failed at its address and loaded over http, https or wsrv.nl. ⧗: the server did not answer. ⟲: tiles that asked the title\'s details.',
  dgPicSec: 'Pictures', dgByName: 'Posters by name: shown · found / looked up', dgByNameD: 'Movies and series without a picture, or whose picture server does not answer: the poster was looked up by name and year, and where it was found. ⧗: sites that did not answer.',
  dgProbe: 'Check of %1', dgProbeD: 'This picture server did not answer the TV, so the app asks it again in the background: its address in the DNS, then one picture over https and http for up to 45 s. ✓ it came, ⧗ no answer, ✗ connection refused, HTTP: it answered with an error.',
  posters: 'Posters by name when the provider has none', postersNote: 'When a title has no picture, or its picture server does not answer, the app looks the poster up by the title\'s name and year on Cinemeta, TVmaze.com and Wikipedia (and TMDB with your own key). Only the name and the year are sent.',
  tmdbRow: 'TMDB key (optional)', tmdbNone: 'no key', tmdbNote: 'Finds more posters, above all for Arabic movies and series. The key is free at themoviedb.org.', tmdbKey: 'TMDB key', tmdbBad: 'The key is not right', tmdbOk: 'The key works',
  tmdbHelp: '1) Open a free account at themoviedb.org  2) In Settings open API and ask for a key  3) Copy the API Key and enter it here (you can send it from your phone with the code).  This product uses the TMDB API but is not endorsed or certified by TMDB.',
  scenes: 'Title page background', scVideo: 'Scenes from the film', scPics: 'Moving pictures', scOffV: 'Still picture',
  scenesNote: 'Silent scenes from the film (or the first episode) play behind its page for about 40 s. They use data and one of the subscription\'s connections. When it is in use, or for 4K films, pictures are shown instead.',
  scOff: 'Film scenes in the background gave this TV trouble twice, so they were changed to pictures. You can turn them back on in Settings.',
  scNone: 'Film scenes do not play in the background on this TV, so it shows moving pictures now. You can try them again in Settings.',
  dgSc: 'Title page background', dgScD: 'Films whose scenes played ✓ · failed ✗ · time to the first scene · longest time to stop them ■ · the last reason they were not shown.',
  dgPics: 'Movies and series listed with a picture', dgPicEmpty: 'Picture fields of those without one',
  dgHostD: 'Per picture server: loaded ✓ · no answer in time ⧗ · refused ✗ · skipped because it never answered ⤼ · average time. And whether the account server is reached directly or through the relay.',
  dgRoute: 'Account server reached', dgRelay: 'through the relay', dgDirect: 'directly', dgNoRelay: 'no relay set up',
  dgPicsD: 'From the lists opened since the app started. Zero means the server sends no picture address in its lists; the app then takes it from the title\'s details.'
};
(function () { var k; for (k in AR) T.I18N.ar[k] = AR[k]; for (k in EN) T.I18N.en[k] = EN[k]; })();
/* the Android and PC versions: what is said above about a TV is different there (they send the MAC themselves, and a VPN on the device covers the app) */
if (!(T.hasAV && !webapis.avplay.__info)) (function () {
  var A = {
    errParse: 'رد غير متوقع من البورتال. تأكد من الرابط والـ MAC. ولو البيانات صحيحة فالسيرفر ممكن يكون محجوب عندك: جرّب VPN.',
    relayNote: 'الريلاي مش مطلوب على الجهاز ده: البرنامج بيبعت الـ MAC بنفسه. بينفع بس لو السيرفر محجوب عندك وعندك ريلاي شغّال في مكان تاني.',
    perfNote: 'يوقف الحركات والانتقالات لتنقّل فوري، ويُنصح به في الأجهزة الضعيفة.',
    vpnAbout: 'الأسهل: شغّل أي برنامج VPN على الجهاز نفسه، وهو بيغطّي التطبيق كمان. أو مرّر اتصالات التطبيق عبر خادم وسيط (ريلاي) تشغّله على جهاز/سيرفر داخل VPN أو في بلد آخر.',
    imgProxyNote: 'لو سيرفر صور المزوّد مش بيرد، الصورة بتتجاب عن طريق wsrv.nl: خدمة مجانية بتجيب الصورة وتصغّرها وتخزّنها. بيوصلها لينك الصورة بس، من غير بيانات حسابك.',
    startLastNote: 'التطبيق يفتح على آخر حساب وآخر قناة على طول. القائمة تظهر من المحفوظ على الجهاز وتتحدّث لوحدها في الخلفية.',
    dgNote: 'أرقام من الجهاز نفسه: سرعة فتح القنوات، التقطيع، إعادة الاتصال، الكاش ومدة طلبات السيرفر. مفيهاش لينكات ولا باسوردات ولا MAC.',
    dgProbeD: T.I18N.ar.dgProbeD.replace(' على الشاشة', ''),
    scOff: 'لقطات الفيلم في الخلفية عملت مشكلة على الجهاز ده مرتين، فاتحوّلت لصور. تقدر ترجّعها من الإعدادات.',
    scNone: 'لقطات الفيلم مش بتشتغل على الجهاز ده، فالخلفية بقت صور متحركة. تقدر تجربها تاني من الإعدادات.'
  }, E = {
    errParse: 'Unexpected reply from the portal. Check the URL and MAC. If they are right, the server may be blocked on your network: try a VPN.',
    relayNote: 'No relay is needed on this device: the app sends the MAC itself. It only helps when the server is blocked on your network and you run a relay somewhere else.',
    perfNote: 'Turns off animations and transitions for instant navigation; recommended on weaker devices.',
    vpnAbout: 'The easiest way: turn on any VPN app on this device, it covers this app too. Or send the app\'s connections through a relay server that you run on a device/server behind a VPN or in another country.',
    imgProxyNote: T.I18N.en.imgProxyNote.replace(' the TV,', ','),
    startLastNote: 'The app opens straight on the last account and its last channel. The list comes from the copy saved on this device and refreshes itself in the background.',
    dgNote: 'Numbers from this device: channel opening speed, stalls, reconnects, cache and server request times. No links, passwords or MAC are shown.',
    dgProbeD: T.I18N.en.dgProbeD.replace(' the TV,', ','),
    scOff: T.I18N.en.scOff.replace('this TV', 'this device'), scNone: T.I18N.en.scNone.replace('this TV', 'this device')
  }, k;
  if (window.ANDROID_APP) { A.scenesNote = T.I18N.ar.scenesNote + ' وعلى باقة الموبايل بتظهر صور بس.'; E.scenesNote = T.I18N.en.scenesNote + ' On mobile data there are pictures only.'; }
  for (k in A) T.I18N.ar[k] = A[k]; for (k in E) T.I18N.en[k] = E[k];
})();

/* ======================================================================
 * helpers
 * ==================================================================== */
function rtl() { return T.getLang() === 'ar'; }
function pad(n) { return ('0' + n).slice(-2); }
function fmtMs(ms) { var s = Math.max(0, Math.floor(ms / 1000)), h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60); s = s % 60; return (h ? h + ':' : '') + pad(m) + ':' + pad(s); }
function isX() { return S.acc && S.acc.type === 'xtream'; }
/* where a provider put a title's picture: the usual fields first (Xtream stream_icon / cover, Stalker screenshot_uri ...), then
 * any field whose value looks like a picture address. Diag.pics (Settings → performance diagnostics) counts the titles read:
 * how many had a picture, from which field, and for those without one the names of the fields that look like picture fields. */
var PIC_KEYS = { xt: ['stream_icon', 'cover', 'cover_big', 'movie_image', 'poster', 'poster_path', 'icon', 'logo', 'image', 'img', 'thumbnail', 'backdrop_path'],
  st: ['screenshot_uri', 'cover', 'cover_big', 'pic', 'poster', 'poster_path', 'logo', 'image', 'img', 'screenshot', 'movie_image', 'icon', 'thumbnail', 'backdrop_path'] };
var PIC_RE = /\.(jpe?g|png|webp|gif|bmp)(\?|#|$)|\/t\/p\/|\/images?\/|\/posters?\/|\/covers?\/|\/screenshots?\//i, PIC_NAME = /pic|img|image|icon|cover|poster|screen|logo|thumb|art|backdrop/i;
function pickPic(c, set) {
  var keys = PIC_KEYS[set], P = T.Diag.pics, i, k, v;
  function str(x) { if (Array.isArray(x)) x = x[0]; return typeof x === 'string' && /\S/.test(x) && x !== '0' && x !== 'null' ? x : ''; }
  P.n++;
  for (i = 0; i < keys.length; i++) { v = str(c[keys[i]]); if (v) { P.ok++; P.by[keys[i]] = (P.by[keys[i]] || 0) + 1; return v; } }
  for (k in c) if (c.hasOwnProperty(k) && !/^(cmd|url|direct_source|stream_url|file|path|link)$/i.test(k)) {
    v = str(c[k]); if (v && v.length < 600 && PIC_RE.test(v) && !/\.(m3u8?|ts|mp4|mkv|avi)(\?|$)/i.test(v)) { P.ok++; P.by[k] = (P.by[k] || 0) + 1; return v; }
  }
  if (!P.empty) { var names = []; for (k in c) if (c.hasOwnProperty(k) && PIC_NAME.test(k)) names.push(k); P.empty = names.length ? names.join(', ') : '-'; }
  return '';
}
function absUrl(u) {
  u = String(u || ''); if (!u) return '';
  if (/^https?:\/\//i.test(u)) return u; if (u.indexOf('//') === 0) return 'http:' + u;
  var m = String(S.portal && S.portal.root || '').match(/^(https?:\/\/[^\/]+)/); if (!m) return '';
  return m[1] + (u.charAt(0) === '/' ? '' : '/') + u;
}
/* the wide pictures of a title: a list on most panels, one address or a JSON text on some */
function backs(v) {
  if (typeof v === 'string') { v = v.replace(/^\s+|\s+$/g, ''); if (v.charAt(0) === '[') { try { v = JSON.parse(v); } catch (e) { v = []; } } else v = [v]; }
  return (Array.isArray(v) ? v : []).filter(function (x) { return typeof x === 'string' && x.length > 6; });
}
/* what the picture loader may use to find a title's poster by name; inf: its details, when they are here */
function picInfo(it, inf, big) {
  var p = { kind: it.kind, name: it.name, year: it.year || '', oname: it.oname || '', imdb: '', tmdb: '', big: big || 0, late: [it.backdrop], hold: false };
  if (inf) { p.y1 = p.year; p.o1 = p.oname; p.year = inf.year || p.year; p.oname = inf.oname || p.oname; p.imdb = inf.imdb || ''; p.tmdb = inf.tmdb || ''; p.late.unshift(inf.backdrop); }
  return p;
}
function btnStep(k) { return k === 'right' ? (rtl() ? -1 : 1) : (rtl() ? 1 : -1); }
function noop() {}
function clockTxt() { var d = new Date(); return pad(d.getHours()) + ':' + pad(d.getMinutes()); }

/* ======================================================================
 * data layer (Xtream + Stalker VOD / series)
 * ==================================================================== */
var X = T.Xtream.prototype, P = T.Portal.prototype;

X.vodCats = function (kind) {
  return this.req(kind === 'series' ? 'get_series_categories' : 'get_vod_categories').then(function (a) {
    return (Array.isArray(a) ? a : []).map(function (c) { return { id: String(c.category_id), title: c.category_name || '' }; });
  });
};
X.vodAll = function (kind, cat) {
  var isS = kind === 'series';
  return this.req(isS ? 'get_series' : 'get_vod_streams', cat ? { category_id: cat } : null, 120000).then(function (a) {
    if (!Array.isArray(a)) throw T.mkErr('parse');
    var out = [];
    a.forEach(function (c) {
      var name = String(c.name || c.title || '').replace(/^\s+|\s+$/g, ''); if (!name) return;
      if (isS) out.push({ kind: 'series', id: String(c.series_id), name: name, poster: pickPic(c, 'xt'), cat: String(c.category_id), rating: c.rating || '', year: String(c.releaseDate || c.year || '').slice(0, 4),
        added: Number(c.last_modified) || 0, plot: c.plot || '', backdrop: backs(c.backdrop_path)[0] || '' });
      else out.push({ kind: 'movie', id: String(c.stream_id), name: name, poster: pickPic(c, 'xt'), cat: String(c.category_id), rating: c.rating || '', year: String(c.year || '').slice(0, 4),
        added: Number(c.added) || 0, ext: c.container_extension || 'mp4' });
    });
    return out;
  });
};
/* memory-friendly: one category at a time (3 kept), never the whole catalogue except for an explicit search */
var XPAGE = 120, xcache = { keys: [], map: {} };
X.vodPage = function (kind, cat, page, search, sort) {
  var self = this;
  function slice(arr) { return { items: arr.slice((page - 1) * XPAGE, page * XPAGE), total: arr.length }; }
  if (search) {
    var q = String(search).toLowerCase();
    return this.vodAll(kind).then(function (all) { var r = all.filter(function (x) { return x.name.toLowerCase().indexOf(q) >= 0; }).slice(0, 200); all = null; return { items: r, total: r.length }; });
  }
  var key = (self.acc.id || '') + kind + '|' + cat + '|' + (sort || 'added');
  if (xcache.map[key]) return Promise.resolve(slice(xcache.map[key]));
  return this.vodAll(kind, cat).then(function (arr) {
    if (sort === 'name') { arr.forEach(function (x) { x._k = x.name.toLowerCase(); }); arr.sort(function (a, b) { return a._k < b._k ? -1 : a._k > b._k ? 1 : 0; }); }
    else arr.sort(function (a, b) { return b.added - a.added; });
    xcache.map[key] = arr; xcache.keys.push(key);
    while (xcache.keys.length > 4) delete xcache.map[xcache.keys.shift()];
    return slice(arr);
  });
};
/* TMDB id of a title: given directly, or hidden in the "kinopoisk_url" field (many panels put the TMDB page there) */
function xId(v, url, kind) {
  var n = String(v == null ? '' : v).replace(/\D/g, ''); if (n && n !== '0') return n;
  var m = String(url || '').match(/themoviedb\.org\/(movie|tv)\/(\d+)/); return m && (m[1] === kind) ? m[2] : '';
}
X.vodInfo = function (it) {
  return this.req('get_vod_info', { vod_id: it.id }).then(function (j) {
    var i = (j && j.info) || {}, md = (j && j.movie_data) || {}, bk = backs(i.backdrop_path);
    return { backs: bk, vw: Number(i.video && i.video.width) || 0, kbps: Number(i.bitrate) || 0, plot: i.plot || i.description || '', cast: i.cast || i.actors || '', director: i.director || '', genre: i.genre || '', year: String(i.releasedate || i.releaseDate || '').slice(0, 4),
      rating: i.rating || '', dur: i.duration || '', backdrop: bk[0] || '', poster: i.movie_image || i.cover_big || i.cover || i.stream_icon || '', ext: md.container_extension,
      tmdb: xId(i.tmdb_id || i.tmdb, i.kinopoisk_url, 'movie'), imdb: String(i.imdb_id || '').replace(/\D/g, ''), oname: i.o_name || i.original_name || i.name || '' };
  }).catch(function () { return {}; });
};
X.seriesInfo = function (it) {
  return this.req('get_series_info', { series_id: it.id }).then(function (j) {
    var i = (j && j.info) || {}, eps = (j && j.episodes) || {}, seasons = [], bk = backs(i.backdrop_path);
    if (Array.isArray(eps)) eps = { '1': eps };
    Object.keys(eps).sort(function (a, b) { return Number(a) - Number(b); }).forEach(function (k) {
      seasons.push({ n: Number(k) || 1, eps: (eps[k] || []).map(function (e) {
        var inf = e.info || {};
        return { id: String(e.id), num: Number(e.episode_num) || 0, title: e.title || '', ext: e.container_extension || 'mp4', dur: inf.duration || '', img: inf.movie_image || inf.cover_big || inf.thumbnail || '', plot: inf.plot || '',
          tmdb: String(inf.tmdb_id || '').replace(/\D/g, '') };
      }) });
    });
    return { plot: i.plot || '', cast: i.cast || '', director: i.director || '', genre: i.genre || '', year: String(i.releaseDate || '').slice(0, 4), rating: i.rating || '',
      backs: bk, backdrop: bk[0] || '', poster: i.cover || i.cover_big || i.movie_image || '', seasons: seasons,
      tmdb: xId(i.tmdb || i.tmdb_id, i.kinopoisk_url, 'tv'), oname: i.o_name || i.original_name || i.name || '' };
  }).catch(function () { return { seasons: [] }; });
};
X.vodLink = function (m) {
  var a = this.acc, e = encodeURIComponent;
  return Promise.resolve(this.base + (m.kind === 'episode' ? '/series/' : '/movie/') + e(a.user) + '/' + e(a.pass) + '/' + m.id + '.' + (m.ext || 'mp4'));
};

function stNorm(c, kind) {
  if (!c || !c.name) return null;
  var eps = Array.isArray(c.series) ? c.series : [];
  return { kind: (kind === 'series' || eps.length) ? 'series' : 'movie', id: String(c.id), name: String(c.name).replace(/^\s+|\s+$/g, ''), poster: absUrl(pickPic(c, 'st')),
    cmd: c.cmd || '', plot: c.description || '', year: String(c.year || '').slice(0, 4), rating: c.rating_imdb || c.rating_kinopoisk || '', genre: c.genres_str || c.genre_str || '', cast: c.actors || '', oname: c.o_name || '',
    director: c.director || '', dur: c.time ? String(c.time) : '', eps: eps, cat: String(c.category_id || ''), added: 0 };
}
function stType(kind) { return kind === 'series' ? 'series' : 'vod'; }
P.vodCats = function (kind) {
  return this.call(stType(kind), 'get_categories', {}, true).then(function (js) {
    var out = []; (Array.isArray(js) ? js : []).forEach(function (c) { if (c && c.id != null && String(c.id) !== '*') out.push({ id: String(c.id), title: c.title || c.name || String(c.id) }); }); return out;
  });
};
P.vodPage = function (kind, cat, page, search, sort) {
  var prm = { category: cat || '', sortby: sort === 'name' ? 'name' : 'added', p: page, hd: 0, fav: 0 }; if (search) prm.search = search;
  return this.call(stType(kind), 'get_ordered_list', prm, true).then(function (js) {
    var d = (js && js.data) || [];
    return { items: d.map(function (c) { return stNorm(c, kind); }).filter(Boolean), total: Number(js && js.total_items) || 0 };
  });
};
P.vodInfo = function (it) { return Promise.resolve({ plot: it.plot, cast: it.cast, director: it.director, genre: it.genre, year: it.year, rating: it.rating, dur: it.dur, oname: it.oname || '' }); };
P.seriesInfo = function (it) {
  var eps = [], i; for (i = 0; i < it.eps.length; i++) { var no = Number(it.eps[i]) || (i + 1); eps.push({ id: it.id + ':' + no, num: no, title: '', ser: no, ext: '', dur: '', img: '', plot: '' }); }
  return Promise.resolve({ plot: it.plot, cast: it.cast, director: it.director, genre: it.genre, year: it.year, rating: it.rating, oname: it.oname || '', seasons: [{ n: 1, eps: eps }] });
};
P.vodLink = function (m) {
  return this.call('vod', 'create_link', { cmd: m.cmd, series: m.ser || '', forced_storage: '', disable_ad: 0, download: 0, force_ch_link_check: 0 }, true)
    .then(function (js) { return T.cleanCmd((js && js.cmd) || m.cmd); }).catch(function () { return T.cleanCmd(m.cmd); });
};

function loadKind(kind) {
  S.data = S.data || {};
  if (S.data[kind]) return S.data[kind].promise;
  var p = S.portal, acc = S.acc, d = S.data[kind] = { ready: false }, pr;
  pr = p.vodCats(kind).then(function (c) { d.cats = c; d.items = []; d.lazy = true; });
  d.promise = pr.then(function () { d.ready = true; if (S.acc === acc) updateCounts(); return d; }).catch(function (e) { delete S.data[kind]; throw e; });
  return d.promise;
}

/* ======================================================================
 * history (continue watching) + positions + favorites
 * ==================================================================== */
var Hist = {
  k: function () { return 'hist_' + S.acc.id; },
  all: function () { return Store.get(this.k(), []); },
  save: function (e) { var l = this.all().filter(function (x) { return x.key !== e.key; }); l.unshift(e); Store.set(this.k(), l.slice(0, 40)); },
  remove: function (key) { Store.set(this.k(), this.all().filter(function (x) { return x.key !== key; })); },
  find: function (key) { var l = this.all(), i; for (i = 0; i < l.length; i++) if (l[i].key === key) return l[i]; return null; },
  clear: function () { Store.set(this.k(), []); Store.set('pos_' + S.acc.id, {}); },
  rowItems: function (kind) {
    return this.all().filter(function (e) { return e.kind === kind; }).map(function (e) {
      return { kind: kind, id: e.id, name: e.name, poster: e.poster, cmd: e.cmd, ext: e.ext, cont: true, pos: e.d ? Math.min(1, e.t / e.d) : 0, hist: e, rating: '', eps: e.eps || [] };
    });
  }
};
var Pos = {
  k: function () { return 'pos_' + S.acc.id; },
  get: function (key) { var m = Store.get(this.k(), {}), v = m[key]; return v ? { t: v[0], d: v[1] } : null; },
  set: function (key, t0, d) {
    var m = Store.get(this.k(), {}); m[key] = [Math.round(t0), Math.round(d)];
    var ks = Object.keys(m); if (ks.length > 400) { ks.slice(0, ks.length - 400).forEach(function (x) { delete m[x]; }); }
    Store.set(this.k(), m);
  },
  del: function (key) { var m = Store.get(this.k(), {}); delete m[key]; Store.set(this.k(), m); }
};
var Fav = {
  k: function () { return 'favm_' + S.acc.id; },
  id: function (it) { return it.kind + ':' + it.id; },
  has: function (it) { if (it.kind === 'channel') return !!S.favs[it.id]; return !!Store.get(this.k(), {})[this.id(it)]; },
  toggle: function (it) {
    if (it.kind === 'channel') { if (S.favs[it.id]) delete S.favs[it.id]; else S.favs[it.id] = 1; Store.set('fav_' + S.acc.id, S.favs); return !!S.favs[it.id]; }
    var m = Store.get(this.k(), {}), key = this.id(it), on;
    if (m[key]) { delete m[key]; on = false; }
    else { m[key] = { kind: it.kind, id: it.id, name: it.name, poster: it.poster || '', cmd: it.cmd || '', ext: it.ext || '', eps: it.eps || [], plot: it.plot || '', year: it.year || '', rating: it.rating || '', genre: it.genre || '', cast: it.cast || '', director: it.director || '', dur: it.dur || '', cat: it.cat || '', backdrop: it.backdrop || '' }; on = true; }
    Store.set(this.k(), m); return on;
  },
  items: function (kind) { var m = Store.get(this.k(), {}); return Object.keys(m).map(function (k) { return m[k]; }).filter(function (x) { return x.kind === kind; }); },
  count: function () { var n = 0; S.channels.forEach(function (c) { if (S.favs[c.id]) n++; }); if (!S.liveLoaded) n = Object.keys(S.favs).length; return n + Fav.items('movie').length + Fav.items('series').length; }
};

/* ======================================================================
 * HUB
 * ==================================================================== */
var ICONS = {
  live: '<svg viewBox="0 0 96 96" width="150" height="150" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"><rect x="8" y="24" width="80" height="54" rx="10"/><path d="M34 10l14 14 14-14"/><path d="M30 88h36"/><path d="M42 40l16 11-16 11z" fill="#fff"/></svg>',
  movie: '<svg viewBox="0 0 96 96" width="150" height="150" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"><rect x="12" y="14" width="72" height="68" rx="10"/><path d="M12 32h72M12 64h72M32 14v18M64 14v18M32 64v18M64 64v18"/><path d="M42 40l16 8-16 8z" fill="#fff"/></svg>',
  series: '<svg viewBox="0 0 96 96" width="150" height="150" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"><rect x="14" y="34" width="68" height="46" rx="9"/><path d="M26 22h44M38 10h20"/><path d="M42 48l18 11-18 11z" fill="#fff"/></svg>',
  fav: '<svg viewBox="0 0 96 96" width="150" height="150" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"><path d="M48 82C20 62 10 48 10 34a20 20 0 0 1 38-8 20 20 0 0 1 38 8c0 14-10 28-38 48z" fill="rgba(255,255,255,.18)"/></svg>'
};
var TILES = [
  { k: 'live', t: 'hubLive', g: 'linear-gradient(150deg,#12c2b0,#2563eb)' },
  { k: 'movie', t: 'hubMovies', g: 'linear-gradient(150deg,#8a6bff,#e0409a)' },
  { k: 'series', t: 'hubSeries', g: 'linear-gradient(150deg,#ff9f43,#e5484d)' },
  { k: 'fav', t: 'hubFavs', g: 'linear-gradient(150deg,#ff5d8f,#a3185a)' }
];
function openHub() {
  Player.stop(); T.stageMsg(null); Player.onTime = null; S.playing = null; S.hubOpened = true;
  go('hub'); renderHub(); prefetch();
}
function renderHub(pref) {
  T.applyLang(); if (look()) { look().hub($('#s-hub'), pref); updateCounts(); loadSub(); return; }
  var s = $('#s-hub'), h = '', hist = Hist.all().slice(0, 5);
  h += '<div class="brand"><span class="mark"></span><b>Stalker<span>TV</span></b></div><div class="hubacc">' + esc(S.acc.name) + '</div><div class="hubclock" id="hclock">' + clockTxt() + '</div><div class="hubsub" id="hsub"></div>';
  h += '<div class="hubhello">' + esc(t('hello')) + '</div><div class="tiles">';
  TILES.forEach(function (x) {
    h += '<div class="tile f" data-act="' + x.k + '"><div class="tbg" style="background:' + x.g + '"></div><div class="tic">' + ICONS[x.k] + '</div><div class="tn">' + esc(t(x.t)) + '</div><div class="cnt" id="cnt-' + x.k + '"></div></div>';
  });
  h += '</div>';
  if (hist.length) {
    h += '<div class="contT">' + esc(t('continueW')) + '</div><div class="cont">';
    hist.forEach(function (e) {
      var pg = e.d ? Math.min(100, Math.round(e.t / e.d * 100)) : 0;
      h += '<div class="cc f" data-act="resume" data-key="' + esc(e.key) + '"><div class="ccimg"><span class="ini">' + esc(e.name.charAt(0)) + '</span>' + T.imgTag(e.poster, 'w342', null, picInfo(e)) +
        '</div><div class="ccn" dir="auto">' + esc(e.name) + (e.ep ? '<i>' + esc(t('sNum') + e.ep.season + ' ' + t('eNum') + e.ep.num) + '</i>' : '') + '</div><div class="pg"><u style="width:' + pg + '%"></u></div></div>';
    });
    h += '</div>';
  }
  h += '<div class="hubfoot"><div class="chip2 f" data-act="settings">⚙ ' + esc(t('settingsT')) + '</div><div class="chip2 f" data-act="accounts">⇄ ' + esc(t('switchAcc')) + '</div><div class="chip2 f vpnchip' + (Store.get('vpnMode', 'auto') !== 'off' && T.relayOf({}) ? ' on' : '') + '" data-act="vpn">🛡 VPN</div></div>';
  h += T.hintBar([['', 'OK', t('open')], ['', '⟲', t('back')]]);
  s.innerHTML = h;
  Nav.init(s, pref || '.tile[data-act="live"]');
  updateCounts(); loadSub();
  clearTimeout(renderHub.t); renderHub.t = setTimeout(function () { var c = $('#hclock'); if (c && S.screen === 'hub') c.textContent = clockTxt(); }, 30000);
}
/* ---------- subscription: end date, devices, a warning in the last week ---------- */
var Sub = { acc: '', at: 0, info: null };
function parseEnd(v) {
  if (v == null || v === '') return null;
  if (typeof v === 'number' || /^\d{9,13}$/.test(String(v))) { var n = Number(v); return new Date(n < 1e12 ? n * 1000 : n); }
  var x = String(v).trim(), m;
  if ((m = x.match(/^(\d{4})-(\d{1,2})-(\d{1,2})(?:[ T](\d{1,2}):(\d{2}))?/))) return new Date(+m[1], +m[2] - 1, +m[3], +(m[4] || 23), +(m[5] || 59));
  if ((m = x.match(/^(\d{1,2})[.\/-](\d{1,2})[.\/-](\d{4})(?:[ ,]+(\d{1,2}):(\d{2}))?/))) return new Date(+m[3], +m[2] - 1, +m[1], +(m[4] || 23), +(m[5] || 59));
  var d = new Date(x.replace(/,\s*(\d{1,2}:\d{2}\s*[ap]m)$/i, ' $1')); return isNaN(d.getTime()) ? null : d;
}
function loadSub() {
  var acc = S.acc; if (!acc || !S.portal || !S.portal.accountInfo) return;
  if (Sub.acc === acc.id && Sub.info && Date.now() - Sub.at < 30 * 60 * 1000) { showSub(); return; }
  S.portal.accountInfo().then(function (inf) {
    if (S.acc !== acc || !inf) return;
    var end = inf.unlimited ? 'u' : parseEnd(inf.exp || inf.end_date || inf.expire_billing_date || inf.tariff_expired_date || inf.phone);
    Sub.acc = acc.id; Sub.at = Date.now(); Sub.info = { end: end, max: Number(inf.max) || 0, active: inf.active != null && inf.active !== '' ? Number(inf.active) : null, trial: !!inf.trial };
    showSub();
  }).catch(noop);
}
function daysTxt(n, bare) {               // Arabic counts: يوم واحد / يومين / 3-10 أيام / 11+ يوم
  if (T.getLang() !== 'ar') return n + (n === 1 ? ' day' : ' days') + (bare ? '' : ' left');
  return n === 1 ? 'يوم واحد' : n === 2 ? 'يومين' : n <= 10 ? n + ' أيام' : n + ' يوم';
}
function showSub() {
  var el = $('#hsub'), i = Sub.info; if (!el || S.screen !== 'hub' || !i) return;
  var parts = [], warn = false, days = null, ds = '';
  if (i.end === 'u') parts.push(t('subT') + ': ' + t('subUnlimited'));
  else if (i.end) {
    var d0 = new Date(), d1 = new Date(i.end.getTime()); d0.setHours(12, 0, 0, 0); d1.setHours(12, 0, 0, 0);   // calendar days (ends on the 25th, today the 22nd -> 3)
    days = i.end.getTime() < Date.now() ? -1 : Math.round((d1 - d0) / 86400000);
    try { ds = i.end.toLocaleDateString(T.getLang() === 'ar' ? 'ar-EG' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric' }); } catch (e) { ds = i.end.toDateString(); }
    if (days < 0) { parts.push(t('subT') + ': ' + t('subEnded') + ' (' + ds + ')'); warn = true; }
    else { parts.push(t('subT') + ' ' + t('subUntil') + ' ' + ds); parts.push(days === 0 ? t('subToday') : (t('subLeft') ? t('subLeft') + ' ' : '') + daysTxt(days)); warn = days <= 7; }
  }
  if (i.max) parts.push((i.active != null ? i.active + '/' : '') + i.max + ' ' + t('subDev'));
  if (i.trial) parts.push(t('subTrial'));
  el.textContent = look() ? look().sub(i.end, days, ds, daysTxt) : parts.join('  ·  '); el.className = 'hubsub' + (warn ? ' warn' : '');
  if (warn && days != null && days >= 0) {                     // once a day
    var k = 'subWarn_' + S.acc.id, today = new Date().toDateString();
    if (Store.get(k, '') !== today) { Store.set(k, today); T.toast('⚠ ' + (days === 0 ? t('subToday') : t('subWarn') + ' ' + daysTxt(days, true)) + ' — ' + S.acc.name, 6000); }
  }
}
function updateCounts() {
  if (S.screen !== 'hub') return;
  var c;
  if (look()) { look().counts(); return; }
  c = $('#cnt-live'); if (c) c.textContent = S.liveLoaded ? S.channels.length + ' ' + t('chWord') : '';
  ['movie', 'series'].forEach(function (k) {
    var d = S.data && S.data[k], e = $('#cnt-' + k); if (!e) return;
    e.textContent = d && d.ready ? (d.lazy ? d.cats.length + ' ' + t('catWord') : d.items.length + ' ' + t(k === 'movie' ? 'movWord' : 'serWord')) : '';
  });
  c = $('#cnt-fav'); if (c) { var n = Fav.count(); c.textContent = n ? n + ' ' + t('itemsWord') : ''; }
}
T.liveChanged = function () { updateCounts(); };
function prefetch() {
  var acc = S.acc;
  T.loadLive().catch(noop).then(function () { if (S.acc !== acc) return; updateCounts(); return loadKind('movie').catch(noop); })
    .then(function () { if (S.acc !== acc) return; return loadKind('series').catch(noop); }).then(function () { if (S.acc === acc) updateCounts(); });
}
function hubKey(k) {
  if (k === 'back') { T.showAccounts(S.acc && S.acc.id); return; }
  if (k === 'left' || k === 'right' || k === 'up' || k === 'down') { if (!look() || !look().move(k)) Nav.move(k); return; }
  if (k !== 'ok' || !Nav.cur) return;
  var a = Nav.cur.getAttribute('data-act');
  if (a === 'live') T.enterLive();
  else if (a === 'movie' || a === 'series') openLib(a);
  else if (a === 'fav') openRows(a);
  else if (a === 'settings') openSettings();
  else if (a === 'vpn') openVpn('hub');
  else if (a === 'accounts') T.showAccounts(S.acc.id);
  else if (a === 'resume') { var e = Hist.find(Nav.cur.getAttribute('data-key')); if (e) resumeEntry(e); }
  else if (a === 'title' && look()) { var ti = look().item(Nav.cur.getAttribute('data-key')); if (ti) openDetail(ti, { from: 'hub' }); }
  else if (a === 'chan' && look()) { var ck = Nav.cur.getAttribute('data-key'), ch = S.channels.filter(function (c) { return String(c.id) === ck; })[0]; if (ch) { S.pendingCh = ch.id; T.enterLive(); } }
}

/* ======================================================================
 * ROWS (movies / series / favorites) — Netflix style
 * ==================================================================== */
var R = { kind: '', rows: [], base: null, r: 0, c: 0, sy: 0, sx: {}, zone: 'rows', nodes: {}, tok: 0 };
var CW = 224, RH = 420, VH = 900, VW = 1800;

function openRows(kind) {
  R.kind = kind; R.r = 0; R.c = 0; R.sy = 0; R.sx = {}; R.zone = 'rows'; R.nodes = {}; R.rows = []; R.base = null; var tok = ++R.tok;
  go('rows');
  var s = $('#s-rows');
  s.innerHTML = '<div class="brand"><span class="mark"></span><b>Stalker<span>TV</span></b></div><div class="rtitle">' + esc(t(kind === 'movie' ? 'hubMovies' : kind === 'series' ? 'hubSeries' : 'hubFavs')) + '</div>' +
    (kind === 'fav' ? '' : '<div class="rsearch"><div class="search f" id="rsb"><span class="ic">' + (look() ? look().ic('search', 30) : '🔍') + '</span><input id="rq" type="text" autocomplete="off" placeholder="' + esc(t('searchPh')) + '"></div></div>') +
    '<div id="rowsBox"></div><div id="rowsMsg"></div>' +
    T.hintBar([['', 'OK', t('hintRows')], ['r', '●', t('fav')], ['g', '●', t('search')], ['', '⟲', t('back')]]);
  var rq = $('#rq'); if (rq) rq.addEventListener('input', function () { clearTimeout(rq.t); rq.t = setTimeout(function () { runSearch(rq.value); }, 300); });
  if (kind === 'fav') { buildFavRows(); return; }
  var d = S.data && S.data[kind];
  if (d && d.ready) { R.rows = buildRows(kind, d); finishRows(); return; }
  rowsMsg('load', t(kind === 'movie' ? 'loadingMovies' : 'loadingSeries'));
  loadKind(kind).then(function (dd) { if (tok !== R.tok || S.screen !== 'rows') return; rowsMsg(null); R.rows = buildRows(kind, dd); finishRows(); })
    .catch(function (e) { if (tok === R.tok) rowsMsg('err', T.errText(e)); });
}
function rowsMsg(kind, text) {
  var m = $('#rowsMsg'); if (!m) return;
  m.className = kind || ''; m.innerHTML = kind ? (kind === 'load' ? '<div class="sp"></div>' : '') + '<div>' + esc(text) + '</div>' : '';
}
function buildRows(kind, d) {
  var rows = [], hist = Hist.rowItems(kind), favs = Fav.items(kind);
  if (hist.length) rows.push({ id: 'cont', title: t('continueW'), items: hist });
  if (favs.length) rows.push({ id: 'fav', title: t('hubFavs'), items: favs });
  if (d.lazy) { d.cats.forEach(function (c) { rows.push({ id: 'c' + c.id, title: c.title, items: [], total: -1, page: 0, loader: true, cat: c.id }); }); return rows; }
  var recent = d.items.slice().sort(function (a, b) { return b.added - a.added; }).slice(0, 40);
  if (recent.length) rows.push({ id: 'new', title: t('added'), items: recent });
  var by = {}; d.items.forEach(function (x) { (by[x.cat] = by[x.cat] || []).push(x); });
  d.cats.forEach(function (c) { if (by[c.id]) rows.push({ id: 'c' + c.id, title: c.title, items: by[c.id] }); });
  return rows;
}
function buildFavRows() {
  var rows = [], chans = [];
  if (S.liveLoaded) S.channels.forEach(function (c) { if (S.favs[c.id]) chans.push({ kind: 'channel', id: c.id, name: c.name, poster: c.logo, ch: c }); });
  else if (Object.keys(S.favs).length) { rowsMsg('load', t('loadingCh')); T.loadLive().then(function () { if (S.screen === 'rows' && R.kind === 'fav') { rowsMsg(null); buildFavRows(); } }).catch(function () { rowsMsg(null); }); }
  if (chans.length) rows.push({ id: 'ch', title: t('hubLive'), items: chans });
  var m = Fav.items('movie'), sr = Fav.items('series');
  if (m.length) rows.push({ id: 'm', title: t('hubMovies'), items: m });
  if (sr.length) rows.push({ id: 's', title: t('hubSeries'), items: sr });
  R.rows = rows; R.nodes = {}; var box = $('#rowsBox'); if (box) box.innerHTML = '';
  if (R.r >= rows.length) R.r = Math.max(0, rows.length - 1);
  finishRows(); if (!rows.length && !$('#rowsMsg').innerHTML) rowsMsg('idle', t('empty'));
}
function finishRows() { R.r = Math.max(0, Math.min(R.r, R.rows.length - 1)); clampCol(); R.render(); if (!R.rows.length) rowsMsg('idle', t('empty')); }
function clampCol() { var row = R.rows[R.r]; if (!row) { R.c = 0; return; } R.c = Math.max(0, Math.min(R.c, Math.max(0, row.items.length - 1))); }
function isFavItem(it) { return Fav.has(it); }

function cardNode(it) {
  var n = el('div', 'pcw'), ch = it.kind === 'channel', r = Number(it.rating);
  n.innerHTML = '<div class="pc' + (ch ? ' chn' : '') + '"><div class="img"><span class="ini">' + esc(it.name.charAt(0)) + '</span>' + T.imgTag(it.poster, 'w342', null, ch ? null : picInfo(it)) + '</div>' +
    (r > 0 ? '<span class="rt">★ ' + esc(r.toFixed(1)) + '</span>' : '') + (Fav.has(it) ? '<span class="hf">♥</span>' : '') +
    (it.cont && it.pos ? '<div class="pg"><u style="width:' + Math.round(it.pos * 100) + '%"></u></div>' : '') + '</div><div class="pn" dir="auto">' + esc(it.name) + '</div>';
  return n;
}
function layoutRow(i, nd) {
  var row = R.rows[i], items = row.items, sx = R.sx[i] || 0, n = items.length, c, a, b;
  if (i === R.r) { var cl = R.c * CW; if (cl < sx) sx = cl; else if (cl + CW > sx + VW) sx = cl + CW - VW; if (sx < 0) sx = 0; R.sx[i] = sx; }
  a = Math.max(0, Math.floor(sx / CW) - 1); b = Math.min(n - 1, Math.ceil((sx + VW) / CW) + 1);
  Object.keys(nd.cards).forEach(function (k) { var cc = Number(k); if (cc < a || cc > b) { nd.tk.removeChild(nd.cards[k]); delete nd.cards[k]; } });
  for (c = a; c <= b; c++) {
    var cn = nd.cards[c];
    if (!cn) { cn = cardNode(items[c]); cn.style[rtl() ? 'right' : 'left'] = '0'; nd.tk.appendChild(cn); nd.cards[c] = cn; }
    var x = c * CW - sx, tf = 'translate3d(' + (rtl() ? -x : x) + 'px,0,0)';
    if (cn.__t !== tf) { cn.__t = tf; cn.style.transform = tf; }
    var fc = R.zone === 'rows' && i === R.r && c === R.c; if (cn.__f !== fc) { cn.__f = fc; cn.classList.toggle('focus', fc); }
  }
  nd.sk.style.display = (!n && row.loader && row.total < 0) ? 'block' : 'none';
}
R.render = function () {
  var box = $('#rowsBox'); if (!box) return;
  var top = R.r * RH; if (top < R.sy) R.sy = top; else if (top + RH > R.sy + VH) R.sy = top + RH - VH; if (R.sy < 0) R.sy = 0;
  var first = Math.floor(R.sy / RH), last = Math.min(R.rows.length - 1, first + Math.ceil(VH / RH)), i;
  Object.keys(R.nodes).forEach(function (k) { var kk = Number(k); if (kk < first || kk > last) { box.removeChild(R.nodes[k].el); delete R.nodes[k]; } });
  for (i = first; i <= last; i++) {
    var nd = R.nodes[i];
    if (!nd) {
      nd = { el: el('div', 'rw'), cards: {} }; nd.el.innerHTML = '<div class="rt2"></div><div class="tk"></div><div class="skrow"><i></i><i></i><i></i><i></i><i></i><i></i></div>';
      nd.tk = nd.el.childNodes[1]; nd.sk = nd.el.childNodes[2]; nd.el.firstChild.textContent = R.rows[i].title; box.appendChild(nd.el); R.nodes[i] = nd;
    }
    var rtf = 'translate3d(0,' + (i * RH - R.sy) + 'px,0)'; if (nd.__t !== rtf) { nd.__t = rtf; nd.el.style.transform = rtf; }
    layoutRow(i, nd);
    var row = R.rows[i]; if (row.loader && !row.loading && row.total < 0) loadRowPage(row);
  }
  var sb = $('#rsb'); if (sb) sb.classList.toggle('focus', R.zone === 'search');
};
function loadRowPage(row) {
  if (row.loading || (row.total >= 0 && row.items.length >= row.total)) return;
  row.loading = true; row.page++; var tok = R.tok;
  S.portal.vodPage(R.kind, row.cat, row.page).then(function (r) {
    row.loading = false; row.items = row.items.concat(r.items); row.total = r.total || row.items.length; if (!r.items.length) row.total = row.items.length;
    if (tok === R.tok && S.screen === 'rows') { clampCol(); R.render(); }
  }).catch(function () { row.loading = false; row.total = row.items.length; });
}
function runSearch(q) {
  q = String(q || '').replace(/^\s+|\s+$/g, ''); var tok = ++R.tok;
  if (!q) { if (R.base) { R.rows = R.base; R.base = null; } rowsReset(); R.r = 0; R.c = 0; R.sy = 0; finishRows(); return; }
  if (!R.base) R.base = R.rows;
  function show(items) { if (tok !== R.tok) return; R.rows = [{ id: 'q', title: t('results') + ' (' + items.length + ')', items: items }]; rowsReset(); R.r = 0; R.c = 0; R.sy = 0; finishRows(); }
  var d = S.data[R.kind];
  if (!d.lazy) { var ql = q.toLowerCase(); show(d.items.filter(function (x) { return x.name.toLowerCase().indexOf(ql) >= 0; }).slice(0, 400)); }
  else S.portal.vodPage(R.kind, '', 1, q).then(function (r) { show(r.items); }).catch(function () { show([]); });
}
function rowsReset() { var box = $('#rowsBox'); if (box) box.innerHTML = ''; R.nodes = {}; R.sx = {}; }
function curItem() { var row = R.rows[R.r]; return row ? row.items[R.c] : null; }
function rowsKey(k) {
  if (k === 'back') { if ($('#rq') && $('#rq').value) { $('#rq').value = ''; runSearch(''); return; } openHub(); return; }
  if (R.zone === 'search') {
    if (k === 'down') { R.zone = 'rows'; R.render(); } else if (k === 'ok') { $('#rq').focus(); }
    return;
  }
  var it = curItem();
  if (k === 'up') { if (R.r > 0) { R.r--; clampCol(); R.render(); } else if ($('#rq')) { R.zone = 'search'; R.render(); } }
  else if (k === 'down') { if (R.r < R.rows.length - 1) { R.r++; clampCol(); R.render(); prefetchInfo(); } }
  else if (k === 'left' || k === 'right') {
    var row = R.rows[R.r]; if (!row) return; R.c = Math.max(0, Math.min(R.c + btnStep(k), row.items.length - 1));
    if (row.loader && R.c >= row.items.length - 8) loadRowPage(row);
    R.render(); prefetchInfo();
  }
  else if (k === 'green') { if ($('#rq')) { R.zone = 'search'; R.render(); } }
  else if (k === 'red') {
    if (!it) return; var on = Fav.toggle(it); toast((on ? '♥ ' : '♡ ') + it.name, 1400);
    if (R.kind === 'fav') { buildFavRows(); } else { var nd = R.nodes[R.r]; if (nd && nd.cards[R.c]) { nd.tk.removeChild(nd.cards[R.c]); delete nd.cards[R.c]; } R.render(); }
  }
  else if (k === 'ok') {
    if (!it) return;
    if (it.kind === 'channel') { S.pendingCh = it.id; T.enterLive(); }
    else openDetail(it, { from: 'rows' });
  }
}


/* ======================================================================
 * LIBRARY (movies / series) — side categories + header + poster grid
 * ==================================================================== */
var L = { kind: '', ents: [], sel: 0, sTop: 0, zone: 'list', items: [], total: 0, page: 0, loading: false, tok: 0, gi: 0, gsy: 0, nodes: {}, q: '', cnt: {}, cur: null, title: '', hTok: 0 };
var LCOLS = 5, LCW = 288, LRH = 420, LVIS = 692, SROWS = 13, SRH = 60;
function mir() { return !!look() && look().flip('lib'); }
function libEnts(d) {
  var k = L.kind, e = [{ id: 'new', title: t('added'), cat: '', sort: 'added' }, { id: 'all', title: t(k === 'movie' ? 'allMovies' : 'allSeries'), cat: '', sort: 'name' },
    { id: 'cont', title: t('continueW'), st: 1 }, { id: 'seen', title: t('seenW'), st: 1 }, { id: 'fav', title: t('hubFavs'), st: 1 }];
  d.cats.forEach(function (c) { e.push({ id: 'c' + c.id, title: c.title, cat: c.id, sort: 'added' }); });
  return e;
}
function libStatic(e) {
  var h = Hist.rowItems(L.kind);
  if (e.id === 'cont') return h.filter(function (x) { return x.pos > 0 && x.pos < 0.97; });
  if (e.id === 'seen') return h;
  return Fav.items(L.kind);
}
function libCount(e) { if (e.st) { var n = libStatic(e).length; return n ? String(n) : '0'; } return L.cnt[e.id] ? String(L.cnt[e.id]) : ''; }
function openLib(kind) {
  LCW = look() ? 280 : 288; LCOLS = Math.max(5, Math.floor((LCW * 5 + (T.cw ? T.cw() - 1920 : 0)) / LCW));      // wider phone screens get more posters per row
  L.kind = kind; L.tok++; L.zone = 'list'; L.q = ''; L.items = []; L.total = 0; L.nodes = {}; L.sel = 0; L.sTop = 0; L.cnt = {}; var tok = L.tok;
  go('lib');
  var s = $('#s-lib');
  s.innerHTML = '<div class="lgbg"></div><div class="ltabs"><div class="ltab" data-k="movie">' + esc(t('hubMovies')) + '</div><div class="ltab" data-k="series">' + esc(t('hubSeries')) + '</div></div>' +
    '<div class="lsearch" id="lsb"><span class="ic">' + (look() ? look().ic('search', 30) : '🔍') + '</span><input id="lq" type="text" autocomplete="off" placeholder="' + esc(t('libPh')) + '"></div>' +
    '<div class="lside" id="lside"></div>' +
    '<div class="lhead"><div class="lcat" id="lcat"></div><div class="ltitle" id="ltitle" dir="auto"></div><div class="lmeta" id="lmeta" dir="auto"></div><div class="lplot" id="lplot" dir="auto"></div></div>' +
    '<div class="lcount" id="lcount"></div><div class="lgrid" id="lgrid"><div class="lgtk" id="lgtk"></div></div><div id="lmsg"></div>' +
    T.hintBar([['', 'OK', t('hintRows')], ['r', '●', t('fav')], ['g', '●', t('search')], ['', '⟲', t('back')]]);
  var q = $('#lq'); q.addEventListener('input', function () { clearTimeout(q.t); q.t = setTimeout(function () { libSearch(q.value); }, 350); });
  libMsg('load', t(kind === 'movie' ? 'loadingMovies' : 'loadingSeries')); libAll();
  var d = S.data && S.data[kind];
  (d && d.ready ? Promise.resolve(d) : loadKind(kind)).then(function (dd) {
    if (tok !== L.tok || S.screen !== 'lib') return; L.ents = libEnts(dd); libMsg(null); libSelect(0);
  }).catch(function (e) { if (tok === L.tok) libMsg('err', T.errText(e)); });
}
function libMsg(kind, text) {
  var m = $('#lmsg'); if (!m) return;
  m.className = kind || ''; m.innerHTML = kind ? (kind === 'load' ? '<div class="sp"></div>' : '') + '<div>' + esc(text) + '</div>' : '';
}
function libAll() { libTabs(); libSide(); libGrid(); libHead(); }
function libTabs() {
  var s = $('#s-lib'); if (!s) return;
  [].forEach.call(s.querySelectorAll('.ltab'), function (n) { n.classList.toggle('cur', n.getAttribute('data-k') === L.kind); n.classList.toggle('focus', L.zone === 'tabs' && n.getAttribute('data-k') === L.kind); });
  var sb = $('#lsb'); if (sb) sb.classList.toggle('focus', L.zone === 'search');
}
function libSide() {
  var box = $('#lside'); if (!box) return; var n = L.ents.length, i, h = '';
  if (!L.free) { if (L.sel < L.sTop) L.sTop = L.sel; else if (L.sel >= L.sTop + SROWS) L.sTop = L.sel - SROWS + 1; }
  if (L.sTop < 0) L.sTop = 0;
  for (i = L.sTop; i < Math.min(n, L.sTop + SROWS); i++) {
    var e = L.ents[i], c = libCount(e);
    h += '<div data-i="' + i + '" class="sr' + (i === L.sel ? ' cur' : '') + (i === L.sel && L.zone === 'list' ? ' focus' : '') + '"><span class="sn" dir="auto">' + esc(e.title) + '</span><span class="sc">' + esc(c) + '</span></div>';
  }
  box.innerHTML = h; libTabs();
}
function libSelect(i) {
  var e = L.ents[i]; if (!e) return; L.sel = i; L.cur = e; libStart(e, e.title);
}
function libStart(e, title) {
  L.cur = e; L.title = title; L.tok++; L.items = []; L.total = 0; L.page = 0; L.loading = false; L.gi = 0; L.gsy = 0; L.nodes = {}; var g = $('#lgtk'); if (g) g.innerHTML = '';
  if (e.st) { L.items = libStatic(e); L.total = L.items.length; libMsg(L.items.length ? null : 'idle', t('empty')); }
  else { libMsg('load', t(L.kind === 'movie' ? 'loadingMovies' : 'loadingSeries')); libMore(); }
  libAll();
}
function libMore() {
  var e = L.cur; if (!e || e.st || L.loading || (L.page > 0 && L.items.length >= L.total)) return;
  var tok = L.tok; L.loading = true; L.page++;
  S.portal.vodPage(L.kind, e.cat, L.page, e.search || null, e.sort).then(function (r) {
    if (tok !== L.tok) return; L.loading = false;
    L.items = L.items.concat(r.items); L.total = r.total || L.items.length; if (!r.items.length) L.total = L.items.length;
    if (!e.search) L.cnt[e.id] = L.total;
    if (e.id === 'new' && L.page === 1 && L.items.length) keepNew(L.kind, L.items);
    libMsg(L.items.length ? null : 'idle', t('empty')); libGrid(); libHead(); libSide();
  }).catch(function (err) { if (tok !== L.tok) return; L.loading = false; L.total = L.items.length; libMsg(L.items.length ? null : 'err', T.errText(err)); });
}
/* the newest titles as the library last showed them: the other looks put them on the home screen when there is nothing to continue */
function keepNew(kind, l) {
  Store.set('new_' + kind + '_' + S.acc.id, l.slice(0, 8).map(function (x) { return { kind: x.kind, id: x.id, name: x.name, poster: x.poster || '', cmd: x.cmd || '', ext: x.ext || '', eps: x.eps || [], year: x.year || '', rating: x.rating || '', plot: String(x.plot || '').slice(0, 300) }; }));
}
function libSearch(q) {
  q = String(q || '').replace(/^\s+|\s+$/g, '');
  if (!q) { if (L.q) { L.q = ''; libSelect(L.sel); } return; }
  L.q = q; libStart({ id: 'q', cat: '', search: q, sort: 'added' }, t('results') + ': ' + q);
}
function libItem() { return L.items[L.gi] || (L.zone !== 'grid' ? L.items[0] : null); }
function libHead() {
  var it = libItem(), tt = $('#ltitle'); if (!tt) return;
  $('#lcat').textContent = L.title || '';
  tt.textContent = it ? it.name : ''; var meta = [];
  if (it) { if (it.genre) meta.push(it.genre); if (Number(it.rating) > 0) meta.push('★ ' + Number(it.rating).toFixed(1)); if (it.year) meta.push(it.year); }
  $('#lmeta').textContent = meta.join(' · '); $('#lplot').textContent = (it && it.plot) || '';
  var cs = L.cur && L.cur.sort === 'name' ? 'sortName' : L.cur && L.cur.st ? 'sortFav' : 'sortAdded';
  $('#lcount').textContent = (L.cur && L.cur.st ? '' : t(cs) + '   ') + (L.zone === 'grid' && L.items.length ? (L.gi + 1) + ' / ' + (L.total || L.items.length) : (L.total || L.items.length || ''));
  clearTimeout(libHead.t);
  if (it && !it.plot && (it.kind === 'movie' || it.kind === 'series')) libHead.t = setTimeout(function () {
    var tok = ++L.hTok; try { infoCached(it).then(function (inf) { if (tok !== L.hTok || libItem() !== it || !inf) return; if (!it.poster && inf.poster) { it.poster = inf.poster; it.__inf = inf; libPicTile(it, L.gi, inf); } if (!it.plot) it.plot = inf.plot || ''; if (!it.genre) it.genre = inf.genre || ''; $('#lplot').textContent = it.plot; var m2 = []; if (it.genre) m2.push(it.genre); if (Number(it.rating) > 0 || Number(inf.rating) > 0) m2.push('★ ' + Number(it.rating > 0 ? it.rating : inf.rating).toFixed(1)); if (it.year || inf.year) m2.push(it.year || inf.year); $('#lmeta').textContent = m2.join(' · '); }); } catch (e) {}
  }, 260);
}
function libCard(it) {
  var n = el('div', 'gc'), r = Number(it.rating), pi = picInfo(it, it.__inf); pi.hold = !it.__pt && S.acc && S.acc.type === 'xtream';   // libPics asks the details next
  n.innerHTML = '<div class="gp"><span class="ini">' + esc(it.name.charAt(0)) + '</span>' + T.imgTag(it.poster, 'w342', it.__inf ? [it.__inf.poster] : null, pi) +
    (r > 0 ? '<span class="rt">★ ' + esc(r.toFixed(1)) + '</span>' : '') + (Fav.has(it) ? '<span class="hf">♥</span>' : '') +
    (it.cont && it.pos ? '<div class="pg"><u style="width:' + Math.round(it.pos * 100) + '%"></u></div>' : '') + '</div><div class="gn" dir="auto">' + esc(it.name) + '</div>';
  return n;
}
/* tiles left without a picture (the address failed or there was none, and the title was not found by its name): the visible ones
 * ask the title's details, which may hold another picture, the original name or an IMDb / TMDB id (some Xtream panels fill the
 * picture only there) - one request at a time, each time the remote stops for a moment */
function libPicTile(it, i, inf) {
  var nd = L.nodes[i], g = nd && L.items[i] === it && nd.querySelector('.gp'), ini = g && g.querySelector('.ini'), h;
  if (!ini || g.querySelector('img')) return;
  h = T.imgTag(it.poster, 'w342', inf ? [inf.poster] : null, picInfo(it, inf)); if (h) { ini.insertAdjacentHTML('afterend', h); if (inf) T.Diag.img.det++; }
}
T.onImgDead = function (box) {
  var gc = box && box.parentNode, it = gc && gc.__it;
  if (!it || !gc.classList.contains('gc') || it.__pt) return;
  it.__need = 1; libPics();
};
/* a picture server that had stopped answering is back: tiles left with a letter get their picture */
T.onImgAlive = function () {
  if (S.screen !== 'lib') return; var k, it;
  for (k in L.nodes) if (L.nodes.hasOwnProperty(k)) { it = L.items[Number(k)]; if (it && it.poster) libPicTile(it, Number(k), it.__inf); }
};
function libPics() {
  clearTimeout(libPics.t); if (!S.acc || S.acc.type !== 'xtream') return;
  libPics.t = setTimeout(function () {
    var tok = L.tok, run = libPics.run = (libPics.run || 0) + 1, todo = [], k, it;   // a newer run (tiles that failed meanwhile) takes over
    for (k in L.nodes) if (L.nodes.hasOwnProperty(k)) { it = L.items[Number(k)]; if (it && !it.__pt && (it.__need || !it.poster && !L.nodes[k].querySelector('.gp img')) && (it.kind === 'movie' || it.kind === 'series')) todo.push({ it: it, i: Number(k) }); }
    todo = todo.slice(0, 24);                                               // the screen holds at most 20 tiles
    (function next() {
      var x = todo.shift(); if (!x || tok !== L.tok || run !== libPics.run || S.screen !== 'lib') return;
      x.it.__pt = 1;
      infoCached(x.it).then(function (inf) { if (!inf) return; x.it.__inf = inf; if (!x.it.poster && inf.poster) x.it.poster = inf.poster; libPicTile(x.it, x.i, inf); }, function () {}).then(next);
    })();
  }, 700);
}
function libGrid() {
  var tk = $('#lgtk'); if (!tk) return; var n = L.items.length, fr = Math.floor(L.gi / LCOLS);
  if (fr * LRH < L.gsy) L.gsy = fr * LRH; else if ((fr + 1) * LRH > L.gsy + LVIS) L.gsy = (fr + 1) * LRH - LVIS; if (L.gsy < 0) L.gsy = 0;
  var r0 = Math.floor(L.gsy / LRH), a = Math.max(0, (r0 - 1) * LCOLS), b = Math.min(n - 1, (r0 + 3) * LCOLS - 1), i;
  Object.keys(L.nodes).forEach(function (k) { var kk = Number(k); if (kk < a || kk > b) { tk.removeChild(L.nodes[k]); delete L.nodes[k]; } });
  for (i = a; i <= b; i++) {
    var nd = L.nodes[i];
    if (!nd) { nd = libCard(L.items[i]); nd.__it = L.items[i]; nd.style.transform = 'translate3d(' + (mir() ? -1 : 1) * (i % LCOLS) * LCW + 'px,' + Math.floor(i / LCOLS) * LRH + 'px,0)'; tk.appendChild(nd); L.nodes[i] = nd; }
    var fc = L.zone === 'grid' && i === L.gi; if (nd.__f !== fc) { nd.__f = fc; nd.classList.toggle('focus', fc); }
  }
  var tf = 'translate3d(0,' + (-L.gsy) + 'px,0)'; if (tk.__t !== tf) { tk.__t = tf; tk.style.transform = tf; }
  if (L.items.length - L.gi < LCOLS * 3) libMore();
  libPics();
}
function libKey(k) {
  L.free = false; var z = L.zone, n = L.items.length; if (mir()) k = k === 'left' ? 'right' : k === 'right' ? 'left' : k;
  if (k === 'back') {
    if (L.q) { $('#lq').value = ''; libSearch(''); return; }
    if (z === 'grid') { L.zone = 'list'; libAll(); return; }
    openHub(); return;
  }
  if (z === 'tabs') {
    if (k === 'left' || k === 'right' || k === 'ok') { var nk = k === 'left' ? 'movie' : k === 'right' ? 'series' : (L.kind === 'movie' ? 'series' : 'movie'); if (nk !== L.kind) { openLib(nk); L.zone = 'tabs'; libAll(); } }
    else if (k === 'down') { L.zone = 'search'; libAll(); }
    return;
  }
  if (z === 'search') {
    if (k === 'up') { L.zone = 'tabs'; libAll(); } else if (k === 'down') { L.zone = 'list'; libAll(); } else if (k === 'ok') $('#lq').focus();
    return;
  }
  if (k === 'green') { L.zone = 'search'; libAll(); return; }
  if (z === 'list') {
    if (k === 'up') { if (L.sel > 0) { L.sel--; libSide(); libDeb(); } else { L.zone = 'search'; libAll(); } }
    else if (k === 'down') { if (L.sel < L.ents.length - 1) { L.sel++; libSide(); libDeb(); } }
    else if (k === 'right' || k === 'ok') { if (L.sel !== (L.cur && L.ents.indexOf(L.cur))) { clearTimeout(libDeb.t); libSelect(L.sel); } if (L.items.length || k === 'ok') { L.zone = 'grid'; libAll(); } }
    return;
  }
  var it = L.items[L.gi];
  if (k === 'left') { if (L.gi % LCOLS === 0) { L.zone = 'list'; libAll(); } else { L.gi--; libGrid(); libHead(); prefetchInfo(); } }
  else if (k === 'right') { if (L.gi < n - 1) { L.gi++; libGrid(); libHead(); prefetchInfo(); } }
  else if (k === 'up') { if (L.gi >= LCOLS) { L.gi -= LCOLS; libGrid(); libHead(); prefetchInfo(); } }
  else if (k === 'down') { if (L.gi + LCOLS <= n - 1) L.gi += LCOLS; else if (L.gi < n - 1 && Math.floor(L.gi / LCOLS) < Math.floor((n - 1) / LCOLS)) L.gi = n - 1; else libMore(); libGrid(); libHead(); prefetchInfo(); }
  else if (k === 'red') {
    if (!it) return; var on = Fav.toggle(it); toast((on ? '♥ ' : '♡ ') + it.name, 1400);
    if (L.cur && L.cur.id === 'fav') libStart(L.cur, L.title); else { var nd = L.nodes[L.gi]; if (nd) { nd.parentNode.removeChild(nd); delete L.nodes[L.gi]; } libGrid(); libSide(); }
  }
  else if (k === 'ok') { if (it) openDetail(it, { from: 'lib' }); }
}
function libDeb() { clearTimeout(libDeb.t); libDeb.t = setTimeout(function () { if (S.screen === 'lib' && L.zone === 'list') libSelect(L.sel); }, 260); }

/* ======================================================================
 * DETAIL (movie / series)
 * ==================================================================== */
var Dt = { it: null, info: {}, seasons: [], si: 0, ei: 0, zone: 'btns', bi: 0, sy: 0, tok: 0, auto: null };
function itemKey(it) { return (it.kind === 'series' ? 's:' : 'm:') + it.id; }
var INFO = {};
function infoCached(it) { var k = itemKey(it); if (!INFO[k]) { INFO[k] = (it.kind === 'series' ? S.portal.seriesInfo(it) : S.portal.vodInfo(it)); INFO[k].catch(function () { delete INFO[k]; }); } return INFO[k]; }
function prefetchInfo() { clearTimeout(prefetchInfo.t); prefetchInfo.t = setTimeout(function () { var it = S.screen === 'rows' ? curItem() : S.screen === 'lib' ? libItem() : null; if (it && (it.kind === 'movie' || it.kind === 'series')) { try { infoCached(it); } catch (e) {} } }, 220); }
function openDetail(it, opts) {
  opts = opts || {};
  Dt.it = it; Dt.info = {}; Dt.ready = false; Dt.seasons = []; Dt.si = 0; Dt.ei = 0; Dt.zone = 'btns'; Dt.bi = 0; Dt.sy = 0; Dt.auto = opts.auto || null; Dt.from = opts.from || 'hub'; var tok = ++Dt.tok;
  if (it.kind === 'movie' && Dt.auto) { playMovie(it, Dt.auto.ms); return; }
  go('detail'); renderDetail();
  var pr = infoCached(it);
  pr.then(function (info) {
    if (tok !== Dt.tok) return;
    Dt.info = info || {}; Dt.ready = true; Dt.seasons = Dt.info.seasons || [];
    if (it.kind === 'series') {
      var h = Hist.find(itemKey(it)), want = (Dt.auto && Dt.auto.epId) || (h && h.ep && h.ep.id);
      if (want) Dt.seasons.forEach(function (se, si) { se.eps.forEach(function (e, ei) { if (e.id === want) { Dt.si = si; Dt.ei = ei; } }); });
      if (Dt.auto) { var se = Dt.seasons[Dt.si], ep = se && se.eps[Dt.ei]; if (ep) { playEpisode(Dt.si, Dt.ei, Dt.auto.ms); return; } }
    }
    renderDetail();
  });
}
function resumeEntry(e) {
  var it = { kind: e.kind, id: e.id, name: e.name, poster: e.poster, cmd: e.cmd, ext: e.ext, eps: e.eps || [] };
  openDetail(it, { from: 'hub', auto: { ms: e.t, epId: e.ep && e.ep.id } });
}
function detailButtons() {
  var it = Dt.it, b = [], h = it.kind === 'series' ? null : Hist.find(itemKey(it)), p;
  if (it.kind === 'movie') {
    p = Pos.get('m:' + it.id);
    if (p && p.d && p.t > 5000 && p.t / p.d < 0.95) { b.push({ a: 'resume', l: '▶ ' + t('resume') + ' ' + fmtMs(p.t) }); b.push({ a: 'play', l: '↺ ' + t('restart') }); }
    else b.push({ a: 'play', l: '▶ ' + t('play') });
  } else {
    var se = Dt.seasons[Dt.si], ep = se && se.eps[Dt.ei];
    if (ep) { p = Pos.get('e:' + ep.id); var has = p && p.d && p.t > 5000 && p.t / p.d < 0.95; b.push({ a: 'playep', l: '▶ ' + (has ? t('resume') + ' ' : '') + t('sNum') + se.n + ' ' + t('eNum') + (ep.num || (Dt.ei + 1)) }); }
  }
  b.push({ a: 'fav', l: Fav.has(it) ? '♥ ' + t('inFav') : '♡ ' + t('addFav') });
  return b;
}
function renderDetail() {
  var it = Dt.it, inf = Dt.info || {}, s = $('#s-detail');
  var back = inf.backdrop || it.backdrop || it.poster || inf.poster, poster = it.poster || inf.poster || '';
  var meta = [], rt = Number(inf.rating || it.rating); if (inf.year || it.year) meta.push(inf.year || it.year); if (rt > 0) meta.push('★ ' + rt.toFixed(1)); if (it.kind === 'movie' && inf.dur) meta.push(String(inf.dur).replace(/^0+:?/, ''));
  if (inf.genre || it.genre) meta.push(inf.genre || it.genre);
  var btns = detailButtons(), pi = picInfo(it, inf, 1), K = look(), nm = K ? K.name(it.name, it.kind === 'series') : null; if (nm) meta = meta.concat(nm.tags.filter(function (x) { return meta.indexOf(x) < 0; }));
  var h = '<div class="dback">' + T.imgTag(back, '', [inf.backdrop, it.poster, inf.poster], picInfo(it, inf, 2)) + '</div><div class="dshade"></div>';
  h += '<div class="dposter"><span class="ini">' + esc(it.name.charAt(0)) + '</span>' + T.imgTag(poster, 'w500', [inf.poster], pi) + '</div>';
  h += '<div class="dinfo"><h1' + (nm ? ' dir="auto"' : '') + '>' + esc(nm ? nm.t : it.name) + '</h1><div class="dmeta">' + (K ? K.meta(meta) : meta.map(esc).join('  ·  ')) + '</div><div class="dplot">' + esc(inf.plot || it.plot || '') + '</div>';
  if (inf.cast || it.cast) h += '<div class="dcast"><b>' + esc(t('cast')) + ':</b> ' + esc(String(inf.cast || it.cast).slice(0, 160)) + '</div>';
  if (inf.director || it.director) h += '<div class="dcast"><b>' + esc(t('director')) + ':</b> ' + esc(inf.director || it.director) + '</div>';
  h += '<div class="dbtns">' + btns.map(function (x, i) { return '<div class="dbtn' + (i === 0 ? ' pri' : '') + '" data-i="' + i + '">' + (K ? K.btn(x, Fav.has(it)) : esc(x.l)) + '</div>'; }).join('') + '</div></div>';
  if (it.kind === 'series' && Dt.seasons.length) {
    h += '<div class="dseas">' + Dt.seasons.map(function (se, i) { return '<div class="schip" data-i="' + i + '">' + esc(t('season') + ' ' + se.n) + '</div>'; }).join('') + '</div>';
    h += '<div class="deps"><div class="dsc">' + (Dt.seasons[Dt.si] ? Dt.seasons[Dt.si].eps.map(function (e, i) { return epRow(e, i); }).join('') : '') + '</div></div>';
  }
  h += T.hintBar([['', 'OK', t('play')], ['r', '●', t('fav')], ['', '⟲', t('back')]]);
  s.innerHTML = h; s.__btns = btns; if (K) K.title(s, it); paintDetail();
  if (T.Scenes) T.Scenes.page(it, inf, Dt.seasons, Dt.ready, Dt.tok);                 // the moving background
}
function epRow(e, i) {
  var p = Pos.get('e:' + e.id), pct = p && p.d ? Math.min(100, Math.round(p.t / p.d * 100)) : 0, done = pct >= 95;
  return '<div class="ep" data-i="' + i + '"><div class="epimg">' + T.imgTag(e.img, '') + '<span>' + (e.num || i + 1) + '</span></div>' +
    '<div class="eptx"><b>' + esc(t('episode') + ' ' + (e.num || i + 1) + (e.title ? ' · ' + e.title : '')) + '</b><i>' + esc(e.dur ? look() ? look().len(e.dur) : String(e.dur) : '') + (done ? '  ✓ ' + t('watched') : '') + '</i></div>' + (pct && !done ? '<div class="pg"><u style="width:' + pct + '%"></u></div>' : '') + '</div>';
}
function epView() { return look() ? look().epView() : 372; }                                  // height of the episode list
function paintDetail() {
  var s = $('#s-detail'), i;
  [].slice.call(s.querySelectorAll('.dbtn')).forEach(function (n, k) { n.classList.toggle('focus', Dt.zone === 'btns' && k === Dt.bi); });
  [].slice.call(s.querySelectorAll('.schip')).forEach(function (n, k) { n.classList.toggle('on', k === Dt.si); n.classList.toggle('focus', Dt.zone === 'seas' && k === Dt.si); });
  var eps = [].slice.call(s.querySelectorAll('.ep'));
  eps.forEach(function (n, k) { n.classList.toggle('focus', Dt.zone === 'eps' && k === Dt.ei); n.classList.toggle('cur', k === Dt.ei); });
  var sc = s.querySelector('.dsc');
  if (sc) { var top = Dt.ei * 108, vh = epView(); if (top < Dt.sy) Dt.sy = top; else if (top + 100 > Dt.sy + vh) Dt.sy = look() ? top + 108 - Math.floor((vh + 8) / 108) * 108 : top + 100 - vh; if (Dt.sy < 0) Dt.sy = 0; sc.style.transform = 'translateY(' + (-Dt.sy) + 'px)'; }
}
/* a look may lay the buttons in rows, or one under the other: up and down go to the next row */
function btnRow(d) {
  var l = document.querySelectorAll('#s-detail .dbtn'), c = l[Dt.bi], i, y, by = 1e9, b = -1; if (!c) return false;
  for (i = 0; i < l.length; i++) { y = (l[i].offsetTop - c.offsetTop) * d; if (y > c.offsetHeight / 2 && y < by - 4) { by = y; b = i; } }
  if (b < 0) return false; Dt.bi = b; paintDetail(); return true;
}
function detailKey(k) {
  var it = Dt.it, btns = $('#s-detail').__btns || [];
  if (k === 'back') { backFromDetail(); return; }
  if (k === 'red') { var on = Fav.toggle(it); toast((on ? '♥ ' : '♡ ') + it.name, 1400); renderDetail(); return; }
  var isS = it.kind === 'series' && Dt.seasons.length;
  if (Dt.zone === 'btns') {
    if (k === 'left' || k === 'right') { Dt.bi = Math.max(0, Math.min(Dt.bi + btnStep(k), btns.length - 1)); paintDetail(); }
    else if ((k === 'down' || k === 'up') && btnRow(k === 'down' ? 1 : -1)) { /* done */ }
    else if (k === 'down' && isS) { Dt.zone = 'seas'; paintDetail(); }
    else if (k === 'ok') {
      var a = btns[Dt.bi] && btns[Dt.bi].a;
      if (a === 'fav') { var on2 = Fav.toggle(it); toast((on2 ? '♥ ' : '♡ ') + it.name, 1400); renderDetail(); }
      else if (a === 'play') playMovie(it, 0);
      else if (a === 'resume') { var p = Pos.get('m:' + it.id); playMovie(it, p ? p.t : 0); }
      else if (a === 'playep') { var se = Dt.seasons[Dt.si], ep = se && se.eps[Dt.ei], pp = ep && Pos.get('e:' + ep.id); playEpisode(Dt.si, Dt.ei, pp && pp.d && pp.t / pp.d < 0.95 ? pp.t : 0); }
    }
  } else if (Dt.zone === 'seas') {
    if (k === 'up') { Dt.zone = 'btns'; paintDetail(); }
    else if (k === 'down') { if (Dt.seasons[Dt.si] && Dt.seasons[Dt.si].eps.length) { Dt.zone = 'eps'; paintDetail(); } }
    else if (k === 'left' || k === 'right') { var ni = Math.max(0, Math.min(Dt.si + btnStep(k), Dt.seasons.length - 1)); if (ni !== Dt.si) { Dt.si = ni; Dt.ei = 0; Dt.sy = 0; renderDetail(); Dt.zone = 'seas'; paintDetail(); } }
  } else if (Dt.zone === 'eps') {
    var n = Dt.seasons[Dt.si].eps.length;
    if (k === 'up') { if (Dt.ei > 0) { Dt.ei--; paintDetail(); } else { Dt.zone = 'seas'; paintDetail(); } }
    else if (k === 'down') { if (Dt.ei < n - 1) { Dt.ei++; paintDetail(); } }
    else if (k === 'ok') { var e = Dt.seasons[Dt.si].eps[Dt.ei], q = Pos.get('e:' + e.id); playEpisode(Dt.si, Dt.ei, q && q.d && q.t / q.d < 0.95 ? q.t : 0); }
  }
}
function backFromDetail() { Dt.tok++; if (Dt.from === 'lib' && L.kind) { go('lib'); libSide(); libGrid(); libHead(); } else if (Dt.from === 'rows' && R.rows.length) { go('rows'); R.render(); } else openHub(); }

/* ======================================================================
 * VOD player
 * ==================================================================== */
var V = { ctx: null, osdT: null, seekAcc: 0, seekT: null, lastSave: 0, paused: false, tok: 0, dur: 0, buf: false, slowT: null };
/* what the stage says while AVPlay is buffering or seeking (a seek on a slow server can take a while: say so, the remote still works) */
function vodStage() {
  if (Player.seeking()) T.stageMsg('load', t('seekGo') + ' ' + fmtMs(Player.ms) + (V.slow ? '\n' + t('seekSlow') + '\n' + t('seekBack') : ''));
  else if (V.buf) T.stageMsg('load', t('buffering'));
  else T.stageMsg(null);
}
function playMovie(it, ms) {
  var ext = it.ext || (Dt.info && Dt.info.ext) || 'mp4';
  startVod({ kind: 'movie', item: it, meta: { kind: 'movie', id: it.id, ext: ext, cmd: it.cmd }, key: 'm:' + it.id, title: it.name, sub: '' }, ms);
}
function playEpisode(si, ei, ms) {
  var it = Dt.it, se = Dt.seasons[si], ep = se && se.eps[ei]; if (!ep) return;
  Dt.si = si; Dt.ei = ei;
  startVod({ kind: 'episode', item: it, si: si, ei: ei, ep: ep, season: se.n, meta: { kind: 'episode', id: ep.id, ext: ep.ext, cmd: it.cmd, ser: ep.ser }, key: 'e:' + ep.id,
    title: it.name, sub: t('season') + ' ' + se.n + ' · ' + t('episode') + ' ' + (ep.num || ei + 1) + (ep.title ? ' · ' + ep.title : '') }, ms);
}
function startVod(ctx, ms) {
  var tok = ++V.tok; V.ctx = ctx; V.info = null; V.dur = 0; V.paused = false; V.seekAcc = 0; V.lastSave = 0; V.buf = false; V.slow = false; clearTimeout(V.slowT); T.Subs.reset();
  T.Diag.cur = { name: ctx.title, t0: Date.now(), buf: 0, bufMs: 0, rc: 0, proto: '' };
  if (!Prefs.resume) ms = 0; V.startMs = ms || 0;
  go('vod'); renderVod(); T.stageMsg('load', t('tuning')); showVodOsd(true);
  if (!vodMeta().plot) { var it0 = ctx.item; (it0.kind === 'series' ? S.portal.seriesInfo(it0) : S.portal.vodInfo(it0)).then(function (inf) { if (tok !== V.tok || !inf) return; V.info = inf; refreshVodMeta(); }).catch(function () {}); }
  S.portal.vodLink(ctx.meta).then(function (url) { return T.Scenes ? T.Scenes.free(ctx.item, Dt.tok).then(function () { return url; }) : url; }).then(function (url) {
    if (tok !== V.tok) return;
    if (T.Diag.cur) T.Diag.cur.tLink = Date.now();
    Player.play(url, {
      onState: function (st) { if (tok !== V.tok) return; V.buf = st === 'buffering'; vodStage(); if (st === 'playing') { if (ctx.again) T.Scenes.started(); showVodOsd(); } },
      onSeek: function (on) {
        if (tok !== V.tok) return; clearTimeout(V.slowT); V.slow = false;
        if (on) V.slowT = setTimeout(function () { if (tok === V.tok && Player.seeking()) { V.slow = true; vodStage(); } }, 10000);
        vodStage(); showVodOsd(on);
      },
      onError: function () {
        if (tok !== V.tok) return;
        var w = !Player.firstAt && T.Scenes ? T.Scenes.refused(ctx.again || 0) : 0;      // the server may still be counting the background's connection: tried again by itself
        if (w) { ctx.again = (ctx.again || 0) + 1; Player.stop(); T.stageMsg('load', t('tuning')); setTimeout(function () { if (tok === V.tok) startVod(ctx, ms); }, w); return; }
        T.stageMsg('err', t('playErr') + '\n' + t('retryHint')); showVodOsd(true);
      },
      onEnd: function () { if (tok === V.tok) vodEnded(); },
      onReady: function () { if (tok !== V.tok) return; V.dur = Player.dur; updateVodBar(Player.ms); var tt = $('#vtot'); if (tt) tt.textContent = fmtMs(V.dur); T.Subs.ready(); if (T.Subs.vodReady) T.Subs.vodReady(); Quality.load(Player.master || Player.url).then(function () { if (tok === V.tok) refreshVq(); }); }
    }, { vod: true, startMs: ms || 0, onTime: function (m) { if (tok === V.tok) onVodTime(m); }, onSub: function (txt, d) { if (tok === V.tok) T.Subs.cue(txt, d); } });
  });
}
/* what is playing (title, year, TMDB id, season / episode) for the subtitle search */
T.vodCtx = function () {
  var c = V.ctx; if (!c) return null;
  var it = c.item, inf = V.info || (Dt.it && Dt.it.id === it.id && Dt.info) || {}, ep = c.ep || {};
  return { key: c.key, kind: c.kind, name: it.name || '', oname: inf.oname || it.oname || '', year: String(inf.year || it.year || ''), tmdb: inf.tmdb || '', imdb: inf.imdb || '',
    season: c.season || 1, ep: c.kind === 'episode' ? (ep.num || (c.ei + 1)) : 0, eptmdb: ep.tmdb || '', title: c.title, sub: c.sub, tok: V.tok, startMs: V.startMs || 0 };
};
/* metadata shown in the infobar: plot, year, rating, genre (loaded on demand when resuming straight from the hub) */
function vodMeta() {
  var c = V.ctx, it = c.item, inf = V.info || (Dt.it && Dt.it.id === it.id && Dt.info) || {}, ep = c.ep || {};
  return { plot: ep.plot || inf.plot || it.plot || '', year: inf.year || it.year || '', rating: inf.rating || it.rating || '', genre: inf.genre || '', dur: inf.dur || '', poster: it.poster || inf.poster || '' };
}
function vodMetaHtml() {
  var m = vodMeta(), h = '', r = parseFloat(m.rating);
  if (m.year) h += '<span class="vc">' + esc(m.year) + '</span>';
  if (r > 0) h += '<span class="vc star">★ ' + (r > 10 ? r : r.toFixed(1)) + '</span>';
  if (m.genre) h += '<span class="vg">' + esc(String(m.genre).split(/[,\/|]/)[0].replace(/^\s+|\s+$/g, '')) + '</span>';
  return { chips: h, plot: m.plot ? String(m.plot).replace(/<[^>]*>/g, '') : '' };
}
function renderVod() {
  var c = V.ctx, s = $('#s-vod'), m = vodMeta(), mh = vodMetaHtml(), d = new Date();
  s.innerHTML = '<div class="vcen" id="vcen">❚❚</div><div class="vp">' +
    '<div class="vp-ps"><span class="li">' + esc(c.title.charAt(0)) + '</span>' + T.imgTag(m.poster, 'w342', null, picInfo(c.item, V.info)) + '</div>' +
    '<div class="vp-main"><div class="vp-t" dir="auto">' + esc(c.title) + '</div>' + (c.sub ? '<div class="vp-sub">' + esc(c.sub) + '</div>' : '') +
    '<div class="vp-meta" id="vmeta">' + mh.chips + '</div><div class="vp-plot" id="vplot">' + esc(mh.plot) + '</div>' +
    '<div class="vbar"><u id="vfill"></u><i id="vknob"></i></div>' +
    '<div class="vtimes"><span id="vcur">0:00</span><span class="vrem" id="vrem"></span><span id="vtot">0:00</span></div></div>' +
    '<div class="ib-side"><div class="ib-clock" id="vclk">' + T.clock2() + '</div><div class="ib-date">' + esc(T.dateTxt()) + '</div><div id="vq">' + T.qHtml(true) + '</div></div></div>' +
    '<div class="vhint"><span><b class="k">◀ ▶</b>' + esc(t('hintSeek')) + '</span><span><b class="k">OK</b>' + esc(t('hintPause')) + '</span><span><b class="k">▲</b>' + esc(t('hintMenu')) + '</span>' +
    (c.kind === 'episode' ? '<span><b class="k">CH</b>' + esc(t('nextEp')) + '</span>' : '') + '</div>';
}
/* refresh pieces that arrive late (movie info, HLS variant list) without rebuilding the bar */
function refreshVodMeta() {
  var mh = vodMetaHtml(), a = $('#vmeta'), b = $('#vplot'); if (a) a.innerHTML = mh.chips; if (b) b.textContent = mh.plot;
}
function refreshVq() { var e = $('#vq'); if (e) e.innerHTML = T.qHtml(true); }
function showVodOsd(keep) {
  var s = $('#s-vod'); s.classList.add('show'); clearTimeout(V.osdT);
  var k = $('#vclk'); if (k) k.textContent = T.clock2();
  if (!keep && !V.paused && !Player.seeking()) V.osdT = setTimeout(function () { s.classList.remove('show'); }, 5200);   // the bar stays while a jump runs
}
function updateVodBar(ms) {
  var f = $('#vfill'), kn = $('#vknob'), c = $('#vcur'); if (!f) return;
  var pct = V.dur ? Math.max(0, Math.min(100, ms / V.dur * 100)) : 0;
  f.style.width = pct + '%'; kn.style[rtl() ? 'right' : 'left'] = pct + '%'; if (c) c.textContent = fmtMs(ms);
  var r = $('#vrem'); if (r) { if (V.dur) { var end = new Date(Date.now() + (V.dur - ms)); r.textContent = t('remain') + ' ' + fmtMs(V.dur - ms) + '  ·  ' + t('endsAt') + ' ' + ('0' + end.getHours()).slice(-2) + ':' + ('0' + end.getMinutes()).slice(-2); } else r.textContent = ''; }
}
function onVodTime(ms) {
  if (!V.dur && Player.dur) { V.dur = Player.dur; var tt = $('#vtot'); if (tt) tt.textContent = fmtMs(V.dur); }
  if (!V.seekAcc) updateVodBar(ms);
  var now = Date.now(); if (now - V.lastSave > 10000 && ms > 3000) { V.lastSave = now; saveProgress(ms); }
}
function saveProgress(ms) {
  var c = V.ctx; if (!c || !V.dur) return;
  Pos.set(c.key, ms, V.dur);
  var it = c.item, e = { key: itemKey(it), kind: it.kind, id: it.id, name: it.name, poster: it.poster || (Dt.info && Dt.info.poster) || '', cmd: it.cmd || '', ext: it.ext || '', eps: it.eps || [], t: ms, d: V.dur, ts: Date.now(), bg: (V.info && V.info.backdrop) || (Dt.it === it && Dt.info && Dt.info.backdrop) || it.backdrop || '' };   // bg: a wide picture, for the home screen of the other looks
  if (c.kind === 'episode') e.ep = { id: c.ep.id, num: c.ep.num || c.ei + 1, season: c.season };
  Hist.save(e);
}
function vodEnded() {
  var c = V.ctx; if (!c) return;
  Pos.set(c.key, V.dur, V.dur || 1);
  if (c.kind === 'episode') {
    var se = Dt.seasons[c.si], next = se && se.eps[c.ei + 1] ? [c.si, c.ei + 1] : (Dt.seasons[c.si + 1] && Dt.seasons[c.si + 1].eps.length ? [c.si + 1, 0] : null);
    if (next && Prefs.autonext) { toast(t('playingNext'), 1800); var tk = V.tok; setTimeout(function () { if (tk === V.tok) playEpisode(next[0], next[1], 0); }, 900); return; }
  }
  Hist.remove(itemKey(c.item));
  exitVod();
}
function exitVod() {
  var c = V.ctx, ms = Player.ms; V.tok++; clearTimeout(V.seekT); clearTimeout(V.slowT); V.seekAcc = 0;
  if (c && V.dur && ms > 3000 && ms / V.dur < 0.95) saveProgress(ms); else if (c && V.dur && ms / V.dur >= 0.95) { Pos.set(c.key, V.dur, V.dur); Hist.remove(itemKey(c.item)); }
  Player.stop(); T.Subs.stop(); T.stageMsg(null); V.ctx = null;
  if (c && Dt.it === c.item && !Dt.ready && Dt.it.kind === 'movie' && V.info) { Dt.info = V.info; Dt.ready = true; }   // resumed straight from the hub: its page has the details now
  if (Dt.it && S.screen === 'vod') { go('detail'); renderDetail(); } else openHub();
}
function vodKey(k) {
  var c = V.ctx; if (!c) return;
  if (k === 'back' || k === 'stop') { exitVod(); return; }
  if (k === 'ok' || k === 'playpause') { V.paused = Player.toggle(); var cen = $('#vcen'); cen.textContent = V.paused ? '❚❚' : '▶'; cen.classList.add('flash'); setTimeout(function () { cen.classList.remove('flash'); }, 700); showVodOsd(); return; }
  if (k === 'play') { Player.resume(); V.paused = false; showVodOsd(); return; }
  if (k === 'pause') { Player.pause(); V.paused = true; showVodOsd(); return; }
  if (k === 'up' || k === 'yellow' || k === 'info') { if (k === 'info') showVodOsd(); else openMenu('vod'); return; }
  if (k === 'down') { $('#s-vod').classList.remove('show'); return; }
  if (k === 'left' || k === 'right' || k === 'ff' || k === 'rw') {
    var dir = (k === 'ff') ? 1 : (k === 'rw') ? -1 : (k === 'right' ? 1 : -1);
    var step = (k === 'ff' || k === 'rw') ? 30000 : (Math.abs(V.seekAcc) >= 60000 ? 30000 : 10000);
    if (rtl() && (k === 'left' || k === 'right')) dir = -dir; // visual direction: bar fills from the right in Arabic
    V.seekAcc += dir * step; var target = Math.max(0, Math.min(Player.ms + V.seekAcc, V.dur ? V.dur - 2000 : Player.ms + V.seekAcc));
    updateVodBar(target); showVodOsd(true);
    clearTimeout(V.seekT); V.seekT = setTimeout(function () { Player.seek(target); V.seekAcc = 0; showVodOsd(); }, 550); return;
  }
  if ((k === 'chup' || k === 'chdown') && c.kind === 'episode') {
    var se = Dt.seasons[c.si], ni = c.ei + (k === 'chup' ? 1 : -1);
    if (se && se.eps[ni]) { saveProgress(Player.ms); playEpisode(c.si, ni, 0); }
  }
}

/* ======================================================================
 * player menu: quality + audio (shared by live and VOD)
 * ==================================================================== */
var Menu = T.menu;
Menu.items = []; Menu.idx = 0; Menu.mode = '';
function openMenu(mode) {
  Menu.mode = mode; Menu.open = true; Menu.vs = null; Menu.top = 0; Menu.free = false; Menu.acc = 0; buildMenu(); showMenu();
  Quality.load(Player.master || Player.url).then(function (vs) { if (!Menu.open) return; Menu.vs = vs; buildMenu(); showMenu(); });
}
function buildMenu() {
  var it = [], vs = Menu.vs, cur = Player.variant || '';
  it.push({ hdr: true, l: t('quality') });
  it.push({ l: t('auto'), sel: !cur, q: '' });
  if (vs && vs.length) { var seen = {}; vs.forEach(function (v) { var lb = Quality.label(v); if (seen[lb]) return; seen[lb] = 1; it.push({ l: lb, sel: cur === v.url, q: v.url }); }); }
  else if (vs) it.push({ l: t('onlyOne'), dis: true });
  it.push({ hdr: true, l: t('aspect') });
  var cur = T.isTizenAV() && Prefs.aspect === 'zoom' ? 'fill' : (Prefs.aspect || 'fit');
  aspKeys().forEach(function (k) { it.push({ l: aspLabel(k), sel: cur === k, asp: k }); });
  if (T.isTizenAV() && Player.uhd()) { var bw = Player.bigWay(); it.push({ hdr: true, l: t('bigH') }); it.push({ l: t('bigWay').replace('%1', bw[0]).replace('%2', bw[1]), big: 1 }); }
  it.push({ hdr: true, l: t('tools') }); it.push({ l: 'ℹ  ' + t('streamInfo'), info: 1 });
  var au = Player.tracks('AUDIO');
  if (au.length > 1) { it.push({ hdr: true, l: t('audio') }); au.forEach(function (a) { it.push({ l: a.label, au: a.index }); }); }
  var si = T.Subs.menuItems(), oi = Menu.mode === 'vod' && T.Subs.onlineItems ? T.Subs.onlineItems() : [], at = -1;
  si.forEach(function (x, k) { if (at < 0 && x.hdr && x.l === t('subTo')) at = k; });
  if (at < 0) at = si.length;
  si.slice(0, at).concat(oi, si.slice(at)).forEach(function (x) { it.push(x); });
  if (Menu.mode === 'vod' && V.ctx && V.ctx.kind === 'episode') {
    it.push({ hdr: true, l: t('episode') }); it.push({ l: '⏭ ' + t('nextEp'), nav: 1 }); it.push({ l: '⏮ ' + t('prevEp'), nav: -1 });
  }
  Menu.items = it;
  if (Menu.idx >= it.length || it[Menu.idx].hdr || it[Menu.idx].dis) { Menu.idx = 0; stepMenu(1); }
}
function showMenu() {
  var m = $('#pmenu'); m.style.display = 'block';
  // only a window of rows is drawn (the list can hold 50+ languages); it scrolls with the focus
  var n = Menu.items.length, VIS = 9, st = Menu.top || 0;
  if (Menu.free) st = Math.max(0, Math.min(st, Math.max(0, n - VIS)));
  else if (Menu.idx < st + 1) st = Math.max(0, Menu.idx - 1); else if (Menu.idx > st + VIS - 2) st = Math.min(Math.max(0, n - VIS), Menu.idx - VIS + 2);
  if (!Menu.free && st > 0 && Menu.items[st] && !Menu.items[st].hdr) { var hh = st; while (hh > 0 && !Menu.items[hh - 1].hdr) hh--; if (hh > 0 && st - hh < 3 && Menu.idx <= hh + VIS - 2) st = hh - 1; }   // show the section title too, unless that hides the focused row
  Menu.top = st;
  m.innerHTML = '<div class="pmt">' + esc(t('menuTitle')) + '</div>' + (st > 0 ? '<div class="pmmore">▲</div>' : '<div class="pmmore">&nbsp;</div>') + Menu.items.slice(st, st + VIS).map(function (x, k) {
    var i = st + k; return x.hdr ? '<div class="pmh">' + esc(x.l) + '</div>' : '<div data-i="' + i + '" class="pmi' + (i === Menu.idx ? ' focus' : '') + (x.dis ? ' dis' : '') + '">' + (x.sel ? '<b>✓</b>' : '<b></b>') + '<span>' + esc(x.l) + (x.ltr ? ' · <bdi dir="ltr">' + esc(x.ltr) + '</bdi>' : '') + '</span></div>';
  }).join('') + (st + VIS < n ? '<div class="pmmore">▼</div>' : '');
}
function stepMenu(d) {
  var i = Menu.idx, n = Menu.items.length, tries = 0;
  do { i += d; tries++; if (i < 0 || i >= n) return; } while ((Menu.items[i].hdr || Menu.items[i].dis) && tries < n);
  Menu.idx = i;
}
function closeMenu() { Menu.open = false; $('#pmenu').style.display = 'none'; }
T.menuRefresh = function () { if (Menu.open) { buildMenu(); showMenu(); } };
Menu.key = function (k) {
  if (k === 'up' || k === 'down') Menu.free = false;
  if (k === 'back' || k === 'yellow') { closeMenu(); return; }
  if (k === 'up') { stepMenu(-1); showMenu(); return; }
  if (k === 'down') { stepMenu(1); showMenu(); return; }
  if (k !== 'ok') return;
  var x = Menu.items[Menu.idx]; if (!x || x.hdr || x.dis) return;
  var oa = T.Subs.onlineAct ? T.Subs.onlineAct(x) : false; if (oa === 'keep') { buildMenu(); showMenu(); return; } if (oa) { closeMenu(); return; }
  var sa = T.Subs.menuAct(x); if (sa === 'keep') { buildMenu(); showMenu(); return; } if (sa) { closeMenu(); return; }
  if (x.big) { Player.bigWay(true); buildMenu(); showMenu(); return; }                 // stays open: the picture beside it shows what the way does
  if (x.asp) { Prefs.aspect = x.asp; T.savePrefs(); Player.applyAspect(); closeMenu(); toast(t('aspect') + ': ' + x.l, 1600); return; }
  if (x.q !== undefined) { closeMenu(); Player.setVariant(x.q); toast(t('changed') + ': ' + x.l, 1600); T.stageMsg('load', t('buffering')); return; }
  if (x.au !== undefined) { Player.selectTrack('AUDIO', x.au); closeMenu(); return; }
  if (x.info) { closeMenu(); showInfo(); return; }
  if (x.nav) { closeMenu(); var c = V.ctx; if (c && c.kind === 'episode') { var se = Dt.seasons[c.si], ni = c.ei + x.nav; if (se && se.eps[ni]) { saveProgress(Player.ms); playEpisode(c.si, ni, 0); } } }
};

/* ---------- stream info panel ---------- */
function prettyCodec(c) {
  c = String(c || ''); var l = c.toLowerCase();
  if (/avc|h\.?264/.test(l)) return 'H.264'; if (/hevc|hvc1|hev1|h\.?265/.test(l)) return 'H.265'; if (/mpeg2|mp2v|mpgv/.test(l)) return 'MPEG-2';
  if (/vp9|vp09/.test(l)) return 'VP9'; if (/av01|av1/.test(l)) return 'AV1'; if (/mp4a|aac/.test(l)) return 'AAC'; if (/eac3|ec-3/.test(l)) return 'E-AC3';
  if (/ac3|ac-3|a52/.test(l)) return 'AC3'; if (/mpga|mp3|mpeg-?1?l?3/.test(l)) return 'MP3'; if (/opus/.test(l)) return 'Opus'; if (/dts/.test(l)) return 'DTS';
  return c.replace(/^(video|audio)\//i, '').toUpperCase().slice(0, 12);
}
function infoRows() {
  var o = Player.info(), r = [], v = [], a = [];
  function row(k, val) { if (val) r.push('<div class="sir"><span>' + esc(t(k)) + '</span><b>' + esc(val) + '</b></div>'); }
  row('siEngine', o.engine);
  if (o.w && o.h) v.push(o.w + '×' + o.h); if (o.vcodec) v.push(prettyCodec(o.vcodec)); if (o.fps) v.push((Math.round(o.fps * 100) / 100) + ' fps');
  row('siVideo', v.join('  ·  '));
  if (o.acodec) a.push(prettyCodec(o.acodec)); if (o.ach) a.push(o.ach + ' ' + t('siCh')); if (o.ahz) a.push((o.ahz / 1000) + ' kHz');
  row('siAudio', a.join('  ·  '));
  var kb = o.kbps || (o.vbr ? Math.round((o.vbr + (o.abr || 0)) / 1000) : 0);
  if (kb) row('siRate', kb >= 1000 ? (kb / 1000).toFixed(1) + ' Mbps' : kb + ' kbps');
  if (o.buf >= 0) row('siBuf', (o.buf / 1000).toFixed(1) + ' ' + t('siSec'));
  if (o.dropped >= 0) row('siDrop', o.dropped + (o.shown > 0 ? ' ' + t('siOf') + ' ' + o.shown : ''));
  row('siKind', o.live ? t('siLive') : t('siVod') + (o.dur ? '  ·  ' + fmtMs(o.pos) + ' / ' + fmtMs(o.dur) : ''));
  var dc = T.Diag && T.Diag.cur;
  if (dc && dc.name) {
    row('siProto', dc.proto);
    if (dc.tFirst) row('siOpen', fmtD(dc.tFirst - dc.t0));
    if (dc.buf) row('siStall', dc.buf + ' × · ' + fmtD(dc.bufMs));
    if (dc.rc) row('siRc', String(dc.rc));
  }
  row('siServer', o.host);
  return '<div class="sit">ℹ ' + esc(t('streamInfo')) + '</div>' + r.join('') + '<div class="sih">' + esc(t('siClose')) + '</div>';
}
function showInfo() {
  var el = $('#sinfo'); if (!el) { el = document.createElement('div'); el.id = 'sinfo'; $('#app').appendChild(el); }
  clearInterval(showInfo.t); var n = 0;
  el.innerHTML = infoRows(); el.style.display = 'block';
  showInfo.t = setInterval(function () { if (++n > 20 || (S.screen !== 'full' && S.screen !== 'vod')) { hideInfo(); return; } el.innerHTML = infoRows(); }, 1000);
}
function hideInfo() { clearInterval(showInfo.t); var el = $('#sinfo'); if (el) el.style.display = 'none'; }
function infoOpen() { var el = $('#sinfo'); return !!(el && el.style.display === 'block'); }
T.showInfo = showInfo; T.hideInfo = hideInfo; T.infoOpen = infoOpen;
document.addEventListener('keydown', function (e) {               // any key closes it; Back only closes it
  if (!infoOpen()) return; hideInfo();
  if (e.keyCode === 10009 || e.keyCode === 8 || e.keyCode === 27 || e.keyCode === 461) { e.stopPropagation(); e.preventDefault(); }
}, true);

/* ======================================================================
 * SETTINGS (Netflix-style list)
 * ==================================================================== */
var QUAL = ['auto', '1080', '720', '480', '360'];
function diagVal() { var c = Store.get('crash', null); return c ? c.screen : t('diagNone'); }
function diagDesc() { var c = Store.get('crash', null), e = Store.get('lastErr', null); return (c ? t('diagScreen') + ': ' + c.screen + '. ' : '') + (e ? t('diagErr') + ': ' + e.m + ' (' + e.l + ')' : ''); }
function qLabel(q) { return q === 'auto' ? t('auto') : q + 'p'; }
var St = { sy: 0 }, SCNT = { video: 'scVideo', pics: 'scPics', off: 'scOffV' };
var ASPK = ['fit', 'fill', 'zoom', '169', '43', '219'], ASPK_TV = ['fit', 'auto', 'fill', '169', '43', '219'], ASPT = { fit: 'aspFit', auto: 'aspAuto', fill: 'aspFill', zoom: 'aspZoom', '169': 'asp169', '43': 'asp43', '219': 'asp219' };
function aspKeys() { return T.isTizenAV() ? ASPK_TV : ASPK; }   // Samsung's player: no zoom (it cannot crop), and its own "auto"
function aspLabel(k) { return t(ASPT[k] || 'aspFit'); }
function pcEngine() { var e = Store.get('pcplayer', 'vlc'); return e === 'builtin' ? 'ffmpeg' : (e === 'ffmpeg' || e === 'vlcwin' ? e : 'vlc'); }
function openSettings(pref) {
  var y0 = pref && S.screen === 'settings' && !St.pick && !St.vpn && !St.os && !St.dg && !St.sk ? St.sy : 0;     // changing a value keeps the list where it was
  St.pick = false; St.vpn = false; St.os = false; St.dg = false; St.sk = false; go('settings'); T.applyLang(); var s = $('#s-settings');
  function row(act, label, val, desc) { return '<div class="srow f" data-act="' + act + '" data-desc="' + esc(desc || '') + '"><span class="sl">' + esc(label) + '</span><span class="sv">' + esc(val) + '</span></div>'; }
  function onOff(v) { return v ? t('on') : t('off'); }
  var h = '<div class="brand"><span class="mark"></span><b>Stalker<span>TV</span></b></div><div class="rtitle">' + esc(t('settingsT')) + '</div><div class="sbox" id="sbox"><div class="sin">';
  h += '<div class="sh">' + esc(t('playback')) + '</div>' + row('quality', t('defQuality'), qLabel(Prefs.quality), t('qualNote')) + row('autonext', t('autoNext'), onOff(Prefs.autonext), '') +
    row('resume', t('resumePlay'), onOff(Prefs.resume), '') + row('fast', t('fastStart'), onOff(Prefs.fast), t('fastNote')) + row('startLast', t('startLast'), onOff(Prefs.startLast), t('startLastNote')) + (window.ANDROID_APP ? row('engine', t('engine'), Store.get('aengine', 'vlc') === 'exo' ? 'ExoPlayer' : 'VLC', t('aEngineNote')) : T.hasAV ? row('engine', t('engine'), ({ auto: t('engAuto'), html5: 'HTML5', avplay: 'AVPlay' })[T.engineMode()], t('engineNote')) : (window.PC && window.PC.vlc ? row('engine', t('engine'), ({ vlc: 'VLC', vlcwin: t('engVlcWin'), ffmpeg: 'ffmpeg' })[pcEngine()], t('pcPlayerNote')) : '')) + row('aspect', t('aspect'), aspLabel(T.isTizenAV() && Prefs.aspect === 'zoom' ? 'fill' : Prefs.aspect), T.isTizenAV() ? t('aspTvNote') : t('aspNote')) + row('hist', t('clearHist'), '', '');
  h += '<div class="sh">' + esc(t('subsT')) + '</div>' + row('subs', t('subAuto'), onOff(Prefs.subs), t('subNote')) + row('subLang', t('subTo'), T.Subs.langName(Prefs.subLang), '') + row('subBoth', t('subBoth'), onOff(Prefs.subBoth), '') + row('subSize', t('subSize'), t(Prefs.subSize === 'xl' ? 'sizeXL' : Prefs.subSize === 'l' ? 'sizeL' : 'sizeM'), '') +
    row('osub', em('🌐 ') + t('osRow'), Store.get('osKey', '') ? t('osOnV') : t('osOffV'), t('osRowNote'));
  h += '<div class="sh">' + esc(t('ui')) + '</div>' + row('skin', t('skin'), t('sk_' + (T.skinId() || 'classic')), t('skinNote')) + row('lang', t('lang2'), t('lang'), '') + row('perf', t('perf'), onOff(Prefs.perf), t('perfNote')) + row('scenes', t('scenes'), t(SCNT[Prefs.scenes]), t('scenesNote')) + row('posters', t('posters'), onOff(Prefs.posters), t('postersNote')) +
    row('tmdb', t('tmdbRow'), T.Posters.hasKey() ? '••••' + String(Store.get('tmdbKey', '')).slice(-4) : t('tmdbNone'), t('tmdbNote')) + row('imgProxy', t('imgProxy'), onOff(Prefs.imgProxy), t('imgProxyNote')) +
    (T.ptCan && T.ptCan() ? row('ptype', t('ptRow'), onOff(Store.get('ptype', true) !== false), t('ptNote')) : '') +
    (T.phoneBox ? row('pmode', em('📱 ') + t('pmRow'), T.phoneBox.mode() === 'github' ? 'GitHub' : 'ntfy', t('pmNote')) +
      (T.phoneBox.mode() === 'github' ? row('ghBox', t('ghRow'), T.phoneBox.label(), t('ghRowNote')) + row('ghKey', em('🔐 ') + t('keyRow'), t('keyNew'), t('keyNote')) : '') : '');
  h += '<div class="sh">' + esc(t('conn')) + '</div>' + row('vpn', t('vpnT'), vpnLabel(), t('vpnAbout')) + row('relay', t('relayRow'), '', '') + row('diag', t('diagT'), diagVal(), diagDesc()) + row('perfdiag', em('📊 ') + t('dgT'), '', t('dgNote'));
  h += '<div class="sh">' + esc(t('bkSec')) + '</div>' + row('bkExport', em('💾 ') + (T.Files && T.Files.canSave() ? t('bkExport') : t('bkTv')), '', T.Files && T.Files.canSave() ? t('bkExportNote') : t('bkTvNote')) +
    row('bkImport', em('♻ ') + t('bkImport'), '', T.Files && T.Files.canPick() ? t('bkImportNote') : t('bkTvNote'));
  h += '<div class="sh">' + esc(t('accountT')) + '</div>' + row('edit', t('editAcc'), S.acc ? S.acc.name : '', '') + row('accounts', t('switchAcc'), '', '');
  h += '</div></div><div class="sdesc" id="sdesc"></div>' + T.hintBar([['', 'OK', t('open')], ['', '⟲', t('back')]]);
  s.innerHTML = h; St.sy = y0;
  Nav.init(s, pref ? '[data-act="' + pref + '"]' : null); settingsScroll();
}
var VPNM = ['auto', 'always', 'off'], VPNT = { auto: 'vpnAuto', always: 'vpnAlways', off: 'vpnOff' };
function vpnLabel() { var m = Store.get('vpnMode', 'auto'), r = T.normRelay(Store.get('relay', '')); return r ? t(VPNT[m] || 'vpnAuto') : t('vpnNone'); }
function openVpn(from, pref) {
  St.vpn = true; St.sk = false; St.os = false; St.dg = false; St.vpnFrom = from || St.vpnFrom || 'settings'; St.pick = false; go('settings'); T.applyLang();
  var s = $('#s-settings'), m = Store.get('vpnMode', 'auto'), rel = T.normRelay(Store.get('relay', ''));
  function row(act, label, val, desc) { return '<div class="srow f" data-act="' + act + '" data-desc="' + esc(desc || '') + '"><span class="sl">' + esc(label) + '</span><span class="sv">' + esc(val) + '</span></div>'; }
  var h = '<div class="brand"><span class="mark"></span><b>Stalker<span>TV</span></b></div><div class="rtitle">' + em('🛡 ') + esc(t('vpnT')) + '</div><div class="sbox" id="sbox"><div class="sin">';
  h += '<div class="vnote">' + esc(t('vpnAbout')) + '</div>';
  h += row('vpnAddr', t('vpnAddr'), rel || t('vpnNone'), t('vpnAddrNote')) + row('vpnMode', t('vpnMode'), t(VPNT[m] || 'vpnAuto'), t('vpnModeNote')) +
    row('vpnVideo', t('vpnVideo'), Store.get('vpnVideo', false) ? t('on') : t('off'), t('vpnVideoNote')) + row('vpnTest', t('vpnTest'), St.vpnRes || '', '');
  h += '</div></div><div class="sdesc" id="sdesc"></div>' + T.hintBar([['', 'OK', t('open')], ['', '⟲', t('back')]]);
  s.innerHTML = h; St.sy = 0; Nav.init(s, pref ? '[data-act="' + pref + '"]' : '[data-act="vpnAddr"]'); settingsScroll();
}
function vpnKey(k) {
  if (k === 'back') { St.vpn = false; St.vpnRes = ''; if (St.vpnFrom === 'hub') { if (S.acc && S.portal) openHub(); else T.showAccounts(); } else openSettings('vpn'); return; }
  if (k === 'up' || k === 'down') { Nav.move(k); settingsScroll(); return; }
  if (k !== 'ok' || !Nav.cur) return;
  var a = Nav.cur.getAttribute('data-act');
  if (a === 'vpnMode') { var m = Store.get('vpnMode', 'auto'); Store.set('vpnMode', VPNM[(VPNM.indexOf(m) + 1) % VPNM.length]); openVpn(null, a); }
  else if (a === 'vpnVideo') { Store.set('vpnVideo', !Store.get('vpnVideo', false)); openVpn(null, a); }
  else if (a === 'vpnAddr') T.showRelay(function () { openVpn(null, 'vpnAddr'); });
  else if (a === 'vpnTest') {
    var rel = T.normRelay(Store.get('relay', ''));
    if (!rel) { St.vpnRes = t('vpnNone'); openVpn(null, a); return; }
    St.vpnRes = t('vpnWait'); openVpn(null, a);
    T.xhr(rel + '/ping', {}, 6000).then(function () { St.vpnRes = t('vpnOkT'); if (St.vpn) openVpn(null, a); }).catch(function () { St.vpnRes = t('vpnBadT'); if (St.vpn) openVpn(null, a); });
  }
}
/* internet subtitles (OpenSubtitles): key, optional free account, automatic search */
function openOsub(pref) {
  St.os = true; St.vpn = false; St.dg = false; St.sk = false; St.pick = false; go('settings'); T.applyLang();
  var s = $('#s-settings'), k = String(Store.get('osKey', '') || ''), u = String(Store.get('osUser', '') || '');
  function row(act, label, val, desc) { return '<div class="srow f" data-act="' + act + '" data-desc="' + esc(desc || '') + '"><span class="sl">' + esc(label) + '</span><span class="sv">' + esc(val) + '</span></div>'; }
  var h = '<div class="brand"><span class="mark"></span><b>Stalker<span>TV</span></b></div><div class="rtitle">' + em('🌐 ') + esc(t('osT')) + '</div><div class="sbox" id="sbox"><div class="sin">';
  h += '<div class="vnote">' + esc(t('osAbout')) + '</div>';
  h += row('osKey', t('osKey'), k ? '••••' + k.slice(-4) : t('osKeyNone'), t('osHelpNote')) + row('osAcc', t('osAcc'), u || t('osAccNone'), t('osAccNote')) +
    row('osAuto', t('osAuto'), Store.get('osAuto', true) !== false ? t('on') : t('off'), t('osAutoNote')) + row('osTest', t('osTest'), St.osRes || '', '') +
    row('osHelp', t('osHelp'), '', t('osHelpNote'));
  h += '</div></div><div class="sdesc" id="sdesc"></div>' + T.hintBar([['', 'OK', t('open')], ['', '⟲', t('back')]]);
  s.innerHTML = h; St.sy = 0; Nav.init(s, pref ? '[data-act="' + pref + '"]' : '[data-act="osKey"]'); settingsScroll();
}
function osForm(pref) {
  T.showFields({
    title: 'OpenSubtitles', note: t('osHelpNote'),
    fields: [['osKey', t('osKey'), 'API key', Store.get('osKey', '')], ['osUser', t('osUser'), '', Store.get('osUser', '')], ['osPass', t('osPass'), '', Store.get('osPass', '')]],
    save: function (v) {
      if (v.osUser !== Store.get('osUser', '') || v.osPass !== Store.get('osPass', '') || v.osKey !== Store.get('osKey', '')) Store.set('osTok', null);
      Store.set('osKey', v.osKey.replace(/\s+/g, '')); Store.set('osUser', v.osUser); Store.set('osPass', v.osPass);
    },
    test: function (v) { return T.Subs.osTest ? T.Subs.osTest(v) : Promise.reject(''); },
    back: function () { openOsub(pref); }
  }, pref === 'osAcc' ? '[data-in="osUser"]' : null);
}
function osKeyH(k) {
  if (k === 'back') { St.os = false; St.osRes = ''; openSettings('osub'); return; }
  if (k === 'up' || k === 'down') { Nav.move(k); settingsScroll(); return; }
  if (k !== 'ok' || !Nav.cur) return;
  var a = Nav.cur.getAttribute('data-act');
  if (a === 'osKey' || a === 'osAcc') osForm(a);
  else if (a === 'osAuto') { Store.set('osAuto', Store.get('osAuto', true) === false); openOsub(a); }
  else if (a === 'osTest' && T.Subs.osTest) {
    St.osRes = t('vpnWait'); openOsub(a);
    T.Subs.osTest().then(function (m) { St.osRes = '✓ ' + m; if (St.os) openOsub(a); }, function (e) { St.osRes = '✗ ' + ((e && e.message) || e); if (St.os) openOsub(a); });
  }
}
function openLangPick() {
  go('settings'); St.pick = true; St.dg = false; St.sk = false; var s = $('#s-settings');
  var h = '<div class="brand"><span class="mark"></span><b>Stalker<span>TV</span></b></div><div class="rtitle">' + esc(t('subTo')) + '</div><div class="sbox" id="sbox"><div class="sin">';
  T.Subs.LANGS.forEach(function (x) { h += '<div class="srow f" data-lang="' + esc(x[0]) + '" data-desc=""><span class="sl">' + esc(x[1]) + '</span><span class="sv">' + (Prefs.subLang === x[0] ? '✓' : '') + '</span></div>'; });
  h += '</div></div><div class="sdesc" id="sdesc"></div>' + T.hintBar([['', 'OK', t('open')], ['', '⟲', t('back')]]);
  s.innerHTML = h; St.sy = 0; Nav.init(s, '[data-lang="' + Prefs.subLang + '"]'); settingsScroll();
}
function settingsScroll() {
  var c = Nav.cur, sin = $('#sbox') && $('#sbox').firstChild; if (!c || !sin) return;
  var g = T.Skin && T.Skin.mat() ? 84 : 0, top = c.offsetTop + (g && sin.offsetTop), vh = 790;       // those looks fade the last row away: the chosen one keeps clear of the edge
  if (top < St.sy + 60) St.sy = Math.max(0, top - 80); else if (top + c.offsetHeight + g > St.sy + vh) St.sy = top + c.offsetHeight - vh + (g || 30);
  sin.style.transform = 'translateY(' + (-St.sy) + 'px)'; sin.parentNode.classList.toggle('sc', St.sy > 0); var d = $('#sdesc'); if (d) d.textContent = c.getAttribute('data-desc') || '';
}
/* choosing the look: the names in a column and a picture of the one you stand on; OK changes the whole app at once */
function openSkins(pref) {
  St.sk = true; St.dg = false; St.vpn = false; St.os = false; St.pick = false; go('settings'); T.applyLang(); var s = $('#s-settings'), cur = T.skinId() || 'classic';
  s.innerHTML = '<div class="brand"><span class="mark"></span><b>Stalker<span>TV</span></b></div><div class="rtitle">' + esc(t('skin')) + '</div><div class="skl">' + T.SKINS.map(function (x) {
    return '<div class="srow f' + (x === cur ? ' cur' : '') + '" data-act="' + x + '"><span class="skt"><b>' + esc(t('sk_' + x)) + '</b><i>' + esc(t('skd_' + x)) + '</i></span>' + (x === cur ? '<em class="skon">✓</em>' : '') + '</div>';
  }).join('') + '</div><div class="skp"><img alt=""></div>' + T.hintBar([['', 'OK', t('skinPick')], ['', '⟲', t('back')]]);
  Nav.init(s, '.skl [data-act="' + (pref || cur) + '"]'); skinShow();
}
function skinShow() { var im = $('#s-settings .skp img'); if (im && Nav.cur) im.src = 'img/skin-' + Nav.cur.getAttribute('data-act') + '.jpg'; }
function skinKey(k) {
  if (k === 'back') { St.sk = false; openSettings('skin'); return; }
  if (k === 'up' || k === 'down') { Nav.move(k); skinShow(); return; }
  if (k === 'ok' && Nav.cur) { var id = Nav.cur.getAttribute('data-act'); Prefs.skin = id; T.savePrefs(); T.applySkin(); T.Skin.fonts(); openSkins(id); toast(t('skin') + ': ' + t('sk_' + id), 1800); }
}
function settingsKey(k) {
  if (St.sk) { skinKey(k); return; }
  if (St.dg) { dgKey(k); return; }
  if (St.vpn) { vpnKey(k); return; }
  if (St.os) { osKeyH(k); return; }
  if (St.pick) {
    if (k === 'back') { openSettings('subLang'); return; }
    if (k === 'up' || k === 'down') { Nav.move(k); settingsScroll(); return; }
    if (k === 'ok' && Nav.cur) { Prefs.subLang = Nav.cur.getAttribute('data-lang'); T.savePrefs(); openSettings('subLang'); }
    return;
  }
  if (k === 'back') { if (S.acc && S.portal) openHub(); else T.showAccounts(); return; }
  if (k === 'up' || k === 'down' || k === 'left' || k === 'right') { Nav.move(k); settingsScroll(); return; }
  if (k !== 'ok' || !Nav.cur) return;
  var a = Nav.cur.getAttribute('data-act');
  if (a === 'quality') { Prefs.quality = QUAL[(QUAL.indexOf(Prefs.quality) + 1) % QUAL.length]; T.savePrefs(); openSettings(a); }
  else if (a === 'subs' || a === 'subBoth') { Prefs[a] = !Prefs[a]; T.savePrefs(); openSettings(a); }
  else if (a === 'subLang') openLangPick();
  else if (a === 'subSize') { Prefs.subSize = Prefs.subSize === 'm' ? 'l' : Prefs.subSize === 'l' ? 'xl' : 'm'; T.savePrefs(); openSettings(a); }
  else if (a === 'aspect') { var ak = aspKeys(); Prefs.aspect = ak[(ak.indexOf(Prefs.aspect) + 1) % ak.length]; T.savePrefs(); Player.applyAspect(); openSettings(a); }
  else if (a === 'scenes') { T.Scenes.set(T.Scenes.modes[(T.Scenes.modes.indexOf(Prefs.scenes) + 1) % T.Scenes.modes.length]); openSettings(a); }
  else if (a === 'imgProxy' || a === 'posters') { Prefs[a] = !Prefs[a]; T.savePrefs(); openSettings(a); }
  else if (a === 'tmdb') T.Posters.keyForm(function () { openSettings('tmdb'); });
  else if (a === 'perf') { Prefs.perf = !Prefs.perf; T.savePrefs(); openSettings(a); }
  else if (a === 'ptype') { Store.set('ptype', Store.get('ptype', true) === false); openSettings(a); }
  else if (a === 'pmode') { Store.set('pmode', T.phoneBox.mode() === 'github' ? 'ntfy' : 'github'); openSettings(a); }
  else if (a === 'ghBox') {
    T.showFields({ title: 'GitHub', note: t('ghRowNote'),
      fields: [['ghBox', t('ghFld'), T.phoneBox.def, Store.get('ghBox', T.phoneBox.def)], ['ghPage', t('ghPageFld'), T.phoneBox.pageDef, Store.get('ghPage', T.phoneBox.pageDef)]],
      save: function (v) { if (!T.phoneBox.cfg(v.ghBox)) return t('ghRowNote'); Store.set('ghBox', v.ghBox); Store.set('ghPage', v.ghPage || T.phoneBox.pageDef); },
      test: function (v) {
        var f = T.phoneBox.test(v.ghBox || T.phoneBox.def), pg = T.phoneBox.testPage(v.ghPage || T.phoneBox.pageDef).then(function (m) { return m; }, function (e) { return '✗ ' + e.message; });
        return f.then(function (m) { return pg.then(function (m2) { return m + ' · ' + m2; }); });
      }, back: function () { openSettings('ghBox'); } });
  }
  else if (a === 'ghKey') { T.phoneBox.newKey(); T.toast('🔐 ' + t('keyDone'), 3200); }
  else if (a === 'osub') openOsub();
  else if (a === 'engine' && window.ANDROID_APP) { Store.set('aengine', Store.get('aengine', 'vlc') === 'exo' ? 'vlc' : 'exo'); openSettings(a); }
  else if (a === 'engine' && !T.hasAV) { Store.set('pcplayer', ({ vlc: 'ffmpeg', ffmpeg: 'vlcwin', vlcwin: 'vlc' })[pcEngine()]); openSettings(a); }
  else if (a === 'engine') { Store.set('engine', ({ avplay: 'auto', auto: 'html5', html5: 'avplay' })[T.engineMode()]); Store.set('h5fail_vod', 0); Store.set('h5fail_live', 0); openSettings(a); }
  else if (a === 'autonext' || a === 'resume' || a === 'fast' || a === 'startLast') { Prefs[a] = !Prefs[a]; T.savePrefs(); openSettings(a); }
  else if (a === 'perfdiag') openDiag();
  else if (a === 'skin') openSkins();
  else if (a === 'bkExport' && T.Backup) T.Backup.exportFile();
  else if (a === 'bkImport' && T.Backup) T.Backup.importFile();
  else if (a === 'diag') { Store.set('crash', null); Store.set('lastErr', null); openSettings(a); }
  else if (a === 'hist') { Hist.clear(); toast(t('histCleared'), 1600); }
  else if (a === 'lang') { T.setLang(T.getLang() === 'ar' ? 'en' : 'ar'); openSettings('lang'); }
  else if (a === 'relay') T.showRelay(function () { openSettings('relay'); });
  else if (a === 'vpn') openVpn('settings');
  else if (a === 'edit') T.showForm(S.acc);
  else if (a === 'accounts') T.showAccounts(S.acc.id);
}

/* ---------- performance diagnostics page (Settings): timings and counters only, nothing secret ---------- */
function fmtD(ms) { return ms == null || isNaN(ms) || ms < 0 ? '–' : ms < 1000 ? Math.round(ms) + ' ms' : (ms / 1000).toFixed(ms < 10000 ? 2 : 1) + ' s'; }
function hms(ts) { var d = new Date(ts); return ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2) + ':' + ('0' + d.getSeconds()).slice(-2); }
/* the pictures' part of the page: totals, posters found by name, the check of a server that does not answer, each server */
function dgPics(row) {
  var D = T.Diag, I = D.img, F = D.find || { n: 0, by: {} }, h = '<div class="sh">' + esc(t('dgPicSec')) + '</div>', by;
  function list(o) { return Object.keys(o).sort(function (a, b) { return o[b] - o[a]; }).map(function (k) { return k + ' ' + o[k]; }).join(', '); }
  h += row('i8d', t('dgImg'), I.ok + ' ✓  ·  ' + I.alt + '  ·  ' + I.bad + ' ✗' + (I.slow ? '  ·  ' + I.slow + ' ⧗' : '') + (I.det ? '  ·  ' + I.det + ' ⟲' : ''), t('dgImgD'));
  h += row('i8n', t('dgByName'), T.Posters && T.Posters.on() ? I.name + ' ✓  ·  ' + F.hit + ' / ' + F.n + (F.hit ? '  ·  ' + list(F.by) : '') + (F.net ? '  ·  ' + F.net + ' ⧗' : '') : t('off'), t('dgByNameD'));
  Object.keys(D.probe || {}).slice(0, 2).forEach(function (k, j) { var p = D.probe[k]; h += row('i8p' + j, fmt1(t('dgProbe'), k), 'DNS ' + p.dns + '  ·  https ' + p.https + '  ·  http ' + p.http, t('dgProbeD')); });
  Object.keys(I.hosts).map(function (k) { return [k, I.hosts[k]]; }).filter(function (x) { return x[0] !== '?' && !/^https?:\/\/dns\./.test(x[0]); }).sort(function (a, b) { return b[1].n + b[1].skip - a[1].n - a[1].skip; }).slice(0, 7).forEach(function (x, j) {
    var q = x[1]; h += row('i8h' + j, x[0].replace(/^https:\/\//, ''), q.ok + ' ✓  ·  ' + q.slow + ' ⧗  ·  ' + q.err + ' ✗' + (q.skip ? '  ·  ' + q.skip + ' ⤼' : '') + (q.ok ? '  ·  ' + fmtD(Math.round(q.ms / q.ok)) : ''), t('dgHostD'));
  });
  if (I.last) h += row('i8e', t('dgImgLast'), I.last, t('dgImgD'));
  by = list(D.pics.by); h += row('i8f', t('dgPics'), D.pics.n ? D.pics.ok + ' / ' + D.pics.n + (by ? '  ·  ' + by : '') : '–', t('dgPicsD'));
  if (D.pics.empty) h += row('i8g', t('dgPicEmpty'), D.pics.empty, t('dgPicsD'));
  return h;
}
function fmt1(s, v) { return String(s).replace('%1', v); }
function openDiag(pref) {
  St.dg = true; St.vpn = false; St.os = false; St.sk = false; St.pick = false; go('settings'); T.applyLang();
  var D = T.Diag, s = $('#s-settings'), c = D.cur || {}, hit = D.hit, h, i;
  function row(act, label, val, desc) { return '<div class="srow f" data-act="' + act + '" data-desc="' + esc(desc || '') + '"><span class="sl">' + esc(label) + '</span><span class="sv" dir="ltr">' + esc(val) + '</span></div>'; }
  function rel(x) { return x && c.t0 ? x - c.t0 : null; }
  h = '<div class="brand"><span class="mark"></span><b>Stalker<span>TV</span></b></div><div class="rtitle">' + em('📊 ') + esc(t('dgT')) + ' <small dir="ltr">' + T.VER + '</small></div><div class="sbox" id="sbox"><div class="sin">';
  if (D.img.bad || D.img.slow) h += dgPics(row);                                       // pictures that failed: their numbers first
  h += '<div class="sh">' + esc(t('playback')) + '</div>';
  h += row('i1', t('dgBoot'), D.first ? fmtD(D.first - D.boot) : '–', '');
  h += row('i2', t('dgLast'), c.name ? fmtD(rel(c.tFirst)) + '  ·  ' + c.name : '–', '');
  h += row('i3', t('dgSteps'), c.name ? fmtD(rel(c.tLink)) + ' / ' + fmtD(rel(c.tReady)) + ' / ' + fmtD(rel(c.tFirst)) : '–', '');
  h += row('i4', t('dgProto'), c.proto || '–', '');
  h += row('i5', t('dgBufP'), D.bufParam, '');
  h += row('i6', t('dgBuf'), D.bufEv + '×  ·  ' + fmtD(D.bufMs), '');
  h += row('i7', t('dgRc'), String(D.reconnects), '');
  h += row('i8', t('dgTunes'), D.tunes + ' / ' + D.opens, '');
  h += row('i8b', t('dgSeek'), D.seeks ? D.seeks + '×  ·  ' + fmtD(D.seekLast) + '  ·  ' + fmtD(D.seekMax) + (D.seekFail ? '  ·  ✗ ' + D.seekFail : '') : '–', '');
  h += row('i8c', t('dgWait'), String(D.deferred), '');
  h += row('i8v', t('dgDisp'), D.disp || '–', t('dgDispD'));
  var sc = D.scenes || {}; h += row('i8s', t('dgSc'), t(SCNT[Prefs.scenes]) + '\u200e  ·  ' + sc.ok + ' ✓  ·  ' + sc.bad + ' ✗' + (sc.ok ? '  ·  ' + fmtD(sc.first) : '') + (sc.stop ? '  ·  ■ ' + fmtD(sc.stop) : '') + (sc.why ? '  ·  ' + sc.why : ''), t('dgScD'));
  h += row('i8r', t('dgRoute'), (S.portal && S.portal.via === 'relay' ? t('dgRelay') : t('dgDirect')) + (T.relayOf && T.relayOf(S.acc) ? '' : '  ·  ' + t('dgNoRelay')), t('dgHostD'));
  if (!(D.img.bad || D.img.slow)) h += dgPics(row);
  h += '<div class="sh">' + esc(t('dgList')) + '</div>';
  h += row('i9', t('dgFrom'), D.list === 'cache' ? t('dgCacheW') : D.list === 'server' ? t('dgSrvW') : '–', '');
  h += row('i9b', t('dgLoad'), fmtD(D.listMs) + '  ·  ' + S.channels.length, '');
  h += row('i10', t('dgRev'), D.revalid, t('dgRevNote'));
  h += row('i11', t('dgCache') + ': ' + t('dgListW'), hit.list + ' / ' + hit.listMiss, '');
  h += row('i12', t('dgCache') + ': ' + t('dgEpgW'), hit.epg + ' / ' + hit.epgMiss, '');
  h += row('i13', t('dgCache') + ': ' + t('dgLinks'), hit.link + ' / ' + hit.linkMiss, '');
  h += '<div class="sh">' + esc(t('dgReq')) + '</div>';
  var rq = D.req.slice(-6).reverse(); if (!rq.length) h += row('r0', '–', '', '');
  for (i = 0; i < rq.length; i++) h += row('r' + (i + 1), rq[i].n, fmtD(rq[i].ms) + (rq[i].ok ? '' : '  ✗'), '');
  var mem = '–'; try { var pm = performance.memory; if (pm && pm.usedJSHeapSize) mem = Math.round(pm.usedJSHeapSize / 1048576) + ' / ' + Math.round(pm.jsHeapSizeLimit / 1048576) + ' MB'; } catch (e) {}
  h += '<div class="sh">' + esc(t('dgMem')) + '</div>' + row('m1', 'JS heap', mem, '') + row('m2', 'DOM', document.getElementsByTagName('*').length + ' nodes', '');
  h += '<div class="sh">' + esc(t('dgErr')) + '</div>';
  var er = D.err.slice(-5).reverse(); if (!er.length) h += row('e0', '–', '', '');
  for (i = 0; i < er.length; i++) h += row('e' + (i + 1), hms(er[i].t), er[i].m, '');
  h += row('dgReset', '↺ ' + t('dgReset'), '', '');
  h += '</div></div><div class="sdesc" id="sdesc"></div>' + T.hintBar([['', 'OK', t('dgReset')], ['', '⟲', t('back')]]);
  s.innerHTML = h; St.sy = 0; Nav.init(s, pref ? '[data-act="' + pref + '"]' : null); settingsScroll();
}
function dgKey(k) {
  if (k === 'back') { St.dg = false; openSettings('perfdiag'); return; }
  if (k === 'up' || k === 'down') { Nav.move(k); settingsScroll(); return; }
  if (k === 'ok' && Nav.cur && Nav.cur.getAttribute('data-act') === 'dgReset') {
    var D = T.Diag, x; D.tunes = D.opens = D.reconnects = D.bufEv = D.bufMs = D.seeks = D.seekLast = D.seekMax = D.seekFail = D.deferred = 0; D.img = { ok: 0, alt: 0, name: 0, bad: 0, last: '', det: 0, slow: 0, hosts: {} }; if (D.find) { D.find.n = D.find.hit = D.find.none = D.find.net = 0; D.find.by = {}; } D.probe = {}; if (D.scenes) { D.scenes.ok = D.scenes.bad = D.scenes.n = D.scenes.first = D.scenes.stop = 0; D.scenes.why = ''; } D.pics = { n: 0, ok: 0, by: {}, empty: '' }; D.req = []; D.err = []; for (x in D.hit) D.hit[x] = 0; openDiag('dgReset');
  }
}

/* ======================================================================
 * input while typing (search boxes)
 * ==================================================================== */
T.typing = function (kc, ae) {
  if (S.screen === 'lib') { if (kc === 13 || kc === 40 || kc === 10009 || kc === 27) { ae.blur(); L.zone = kc === 40 || kc === 13 ? (L.items.length ? 'grid' : 'list') : 'search'; libAll(); return true; } return false; }
  if (S.screen !== 'rows') return false;
  if (kc === 13 || kc === 40 || kc === 10009 || kc === 27) { ae.blur(); R.zone = (kc === 40 || kc === 13) ? 'rows' : 'search'; R.render(); return true; }
  return false;
};


/* ======================================================================
 * TOUCH: a tap goes straight to the thing under the finger (no need to focus it first)
 * ==================================================================== */
function up(el, sel, root) { while (el && el !== root && el.nodeType === 1) { if (el.matches && el.matches(sel)) return el; el = el.parentNode; } return null; }
function idxOf(map, node) { for (var k in map) if (map[k] === node) return Number(k); return -1; }
T.tapMedia = function (el, x, y) {
  var sc = S.screen, n, i;
  if (infoOpen()) { hideInfo(); return true; }
  if (Menu.open) {
    n = up(el, '.pmi', null);
    if (n) { i = Number(n.getAttribute('data-i')); if (Menu.items[i] && !Menu.items[i].dis) { Menu.idx = i; Menu.key('ok'); } return true; }
    if ((n = up(el, '.pmmore', null))) {
      var pg = n.textContent.indexOf('▲') >= 0 ? -6 : n.textContent.indexOf('▼') >= 0 ? 6 : 0;
      if (pg) { Menu.free = true; Menu.top = Math.max(0, Math.min((Menu.top || 0) + pg, Math.max(0, Menu.items.length - 9))); showMenu(); }
      return true;
    }
    if (!up(el, '#pmenu', null)) { closeMenu(); return true; }
    return true;
  }
  if (sc === 'lib') {
    if ((n = up(el, '.ltab', null))) { var k = n.getAttribute('data-k'); if (k !== L.kind) { openLib(k); } return true; }
    if (up(el, '.lsearch', null)) { L.zone = 'search'; libAll(); var q = $('#lq'); if (q) q.focus(); return true; }
    if ((n = up(el, '.sr', null))) { i = Number(n.getAttribute('data-i')); clearTimeout(libDeb.t); L.free = false; L.zone = 'list'; libSelect(i); libAll(); return true; }
    if ((n = up(el, '.gc', null))) {
      i = idxOf(L.nodes, n); if (i < 0) return true;
      L.gi = i; L.zone = 'grid'; libGrid(); libHead(); if (L.items[i]) openDetail(L.items[i], { from: 'lib' }); return true;
    }
    return false;
  }
  if (sc === 'rows') {
    if (up(el, '.rsearch', null)) { R.zone = 'search'; R.render(); var rq = $('#rq'); if (rq) rq.focus(); return true; }
    if ((n = up(el, '.pcw', null))) {
      for (var r in R.nodes) { var c = idxOf(R.nodes[r].cards, n); if (c >= 0) { R.r = Number(r); R.c = c; R.zone = 'rows'; R.render(); rowsKey('ok'); return true; } }
    }
    return false;
  }
  if (sc === 'detail') {
    if ((n = up(el, '.dbtn', null))) { Dt.zone = 'btns'; Dt.bi = Number(n.getAttribute('data-i')); paintDetail(); detailKey('ok'); return true; }
    if ((n = up(el, '.schip', null))) { i = Number(n.getAttribute('data-i')); if (i !== Dt.si) { Dt.si = i; Dt.ei = 0; Dt.sy = 0; renderDetail(); } Dt.zone = 'seas'; paintDetail(); return true; }
    if ((n = up(el, '.ep', null))) { Dt.zone = 'eps'; Dt.ei = Number(n.getAttribute('data-i')); paintDetail(); detailKey('ok'); return true; }
    return false;
  }
  if (sc === 'vod') {
    if ((n = up(el, '.vbar', null)) && V.dur) {
      var r2 = n.getBoundingClientRect(), f = (x - r2.left) / Math.max(1, r2.width); if (rtl()) f = 1 - f; f = Math.max(0, Math.min(1, f));
      var tg = Math.round(f * V.dur); updateVodBar(tg); showVodOsd(true); clearTimeout(V.seekT); V.seekT = setTimeout(function () { Player.seek(tg); V.seekAcc = 0; showVodOsd(); }, 150); return true;
    }
    var o = $('#s-vod'); if (!o.classList.contains('show')) { showVodOsd(); return true; }
    vodKey('ok'); return true;
  }
  return false;
};
/* a finger swipe: how many steps and which key, per screen */
T.swipeMedia = function (dir, steps, el) {
  var sc = S.screen, k, n, r;
  if (Menu.open) { for (k = 0; k < steps; k++) stepMenu(dir === 'down' ? 1 : -1); showMenu(); return true; }
  if (sc === 'lib') {
    if (dir === 'left' || dir === 'right') return true;
    var side = up(el, '#lside, .sr', null); L.zone = side ? 'list' : 'grid'; if (!side && !L.items.length) return true;
    for (k = 0; k < steps; k++) libKey(dir); libAll(); return true;
  }
  if (sc === 'rows') {
    n = up(el, '.pcw', null);
    if ((dir === 'left' || dir === 'right') && n) { for (r in R.nodes) if (idxOf(R.nodes[r].cards, n) >= 0) { R.r = Number(r); break; } }
    R.zone = 'rows'; for (k = 0; k < steps; k++) rowsKey(dir); return true;
  }
  return false;
};

/* finger-follow scrolling (dx, dy in design px). returns true when the thing under the finger is scrollable */
function clampN(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }
T.scrollMedia = function (el, dx, dy, axis) {
  var sc = S.screen, n, i;
  if (Menu.open) {                                  // while the menu is open a drag never zaps / seeks underneath
    if (axis !== 'y' || !up(el, '#pmenu', null)) return true;
    Menu.free = true; Menu.acc = (Menu.acc || 0) - dy / 65;
    var ms = Menu.acc < 0 ? Math.ceil(Menu.acc) : Math.floor(Menu.acc);
    if (ms) { Menu.acc -= ms; var top0 = Menu.top || 0; Menu.top = Math.max(0, Math.min(top0 + ms, Math.max(0, Menu.items.length - 9))); if (Menu.top !== top0) showMenu(); }
    return true;
  }
  if (sc === 'settings') {
    var box = $('#sbox'), sin = box && box.firstChild;
    if (!sin || !up(el, '#sbox', null)) return false;
    if (axis !== 'y') return true;
    var smax = Math.max(0, sin.scrollHeight - box.clientHeight + (T.Skin && T.Skin.mat() ? 84 : 40));
    St.sy = clampN(St.sy - dy, 0, smax); box.classList.toggle('sc', St.sy > 0); sin.style.transition = 'none'; sin.style.transform = 'translateY(' + (-St.sy) + 'px)';
    clearTimeout(scrollMedia.st); scrollMedia.st = setTimeout(function () { sin.style.transition = ''; }, 300);
    return true;
  }
  if (sc === 'detail') {
    if (!up(el, '.deps,.dsc,.ep', null) || !Dt.seasons || !Dt.seasons[Dt.si]) return false;
    if (axis !== 'y') return true;
    var cnt = Dt.seasons[Dt.si].eps.length, max = Math.max(0, cnt * 108 - epView() + 8);
    Dt.sy = clampN(Dt.sy - dy, 0, max);
    var lo = Math.ceil(Dt.sy / 108), hi = Math.max(0, Math.floor((Dt.sy + epView() - 100) / 108));
    if (Dt.ei < lo) Dt.ei = Math.min(lo, cnt - 1); else if (Dt.ei > hi) Dt.ei = hi;
    paintDetail(); return true;
  }
  if (sc === 'lib') {
    if (axis !== 'y') return true;
    if (up(el, '#lside, .sr', null)) {
      L.free = true; L.sAcc = (L.sAcc || 0) - dy / 60; var st = L.sAcc < 0 ? Math.ceil(L.sAcc) : Math.floor(L.sAcc);
      if (st) { L.sAcc -= st; L.sTop = clampN(L.sTop + st, 0, Math.max(0, L.ents.length - SROWS)); libSide(); }
      return true;
    }
    if (!up(el, '.lgrid, .gc, #lgtk', null) || !L.items.length) return false;
    var nn = L.items.length, rows = Math.ceil(nn / LCOLS), gmax = Math.max(0, rows * LRH - LVIS + 20);
    L.gsy = clampN(L.gsy - dy, 0, gmax);
    var fr = Math.floor(L.gi / LCOLS), l2 = Math.ceil(L.gsy / LRH), h2 = Math.max(0, Math.floor((L.gsy + LVIS) / LRH) - 1);
    if (fr < l2) fr = l2; else if (fr > h2) fr = h2; fr = Math.min(fr, rows - 1);
    L.gi = Math.min(nn - 1, fr * LCOLS + L.gi % LCOLS);
    libGrid(); clearTimeout(scrollMedia.t); scrollMedia.t = setTimeout(function () { if (S.screen === 'lib') libHead(); }, 120); return true;
  }
  if (sc === 'rows') {
    n = up(el, '.pcw', null);
    if (axis === 'x') {
      if (!n) return false; var r, c;
      for (r in R.nodes) if (idxOf(R.nodes[r].cards, n) >= 0) break;
      r = Number(r); var row = R.rows[r]; if (!row) return false; var cnt2 = row.items.length;
      var sx = clampN((R.sx[r] || 0) + (rtl() ? dx : -dx), 0, Math.max(0, cnt2 * CW - VW + 40)); R.sx[r] = sx; R.r = r;
      var lc = Math.ceil(sx / CW), hc = Math.max(0, Math.floor((sx + VW) / CW) - 1); R.c = clampN(R.c, lc, Math.min(hc, cnt2 - 1));
      if (row.loader && hc >= cnt2 - 8) loadRowPage(row);
      R.render(); return true;
    }
    if (!up(el, '#rowsBox, .rw', null)) return false;
    R.sy = clampN(R.sy - dy, 0, Math.max(0, R.rows.length * RH - VH));
    var lr = Math.ceil(R.sy / RH), hr = Math.max(0, Math.floor((R.sy + VH - RH) / RH));
    R.r = clampN(R.r, Math.min(lr, R.rows.length - 1), hr); clampCol(); R.zone = 'rows'; R.render(); return true;
  }
  return false;
};
function scrollMedia() {}
T.keys.hub = hubKey; T.keys.rows = rowsKey; T.keys.lib = libKey; T.keys.detail = detailKey; T.keys.vod = vodKey; T.keys.settings = settingsKey;
T.openHub = openHub; T.openMenu = openMenu; T.openSettings = openSettings;
T.M = { Hist: Hist, Fav: Fav, Pos: Pos, L: L, Dt: Dt, V: V, St: St, R: R, picInfo: picInfo, fmtMs: fmtMs, vpnLabel: vpnLabel, updateCounts: updateCounts, clock: clockTxt, info: infoCached };   // for js/skins.js
window.__media = { R: R, Dt: Dt, V: V, Hist: Hist, Fav: Fav, Pos: Pos, Menu: Menu, L: L, playMovie: playMovie, openDetail: openDetail, openLib: openLib };
})();
