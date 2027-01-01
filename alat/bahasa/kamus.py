"""Bina data/bahasa.json. Teks Melayu ialah asal; susunan terjemahan: Inggeris, Mandarin, Tamil, Arab.
Guna: python3 alat/bahasa/kamus.py [kamus_i_prayer.json]   (fail pilihan: maksud bacaan dan tajuk langkah daripada I Prayer)"""
import json,os,sys
H=os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
T={
# ---------- lobi ----------
'Memuatkan Masjidil Haram':['Loading Masjid al-Haram','正在加载禁寺','மஸ்ஜிதுல் ஹராம் ஏற்றப்படுகிறது','جارٍ تحميل المسجد الحرام'],
'Mula Belajar Solat':['Start learning to pray','开始学习礼拜','தொழுகை கற்கத் தொடங்கு','ابدأ تعلّم الصلاة'],'Belajar Solat':['Learn Prayer','学习礼拜','தொழுகை','تعلّم الصلاة'],'Kembali ke lobi':['Back to the lobby','返回大厅','முகப்புக்குத் திரும்பு','العودة إلى الرئيسية'],
'Misi Harian':['Daily Missions','每日任务','தினசரி பணி','مهام اليوم'],'Ganjaran':['Rewards','奖励','வெகுமதி','المكافآت'],'Pencapaian':['Badges','成就','சாதனை','الإنجازات'],'Pakaian':['Clothing','服装','உடை','اللباس'],'Masjid':['Mosque','清真寺','பள்ளிவாசல்','المسجد'],'Tetapan':['Settings','设置','அமைப்பு','الإعدادات'],
'Utama':['Home','首页','முகப்பு','الرئيسية'],'Al-Quran':['Quran','古兰经','குர்ஆன்','القرآن'],'Doa':['Dua','祈祷词','துஆ','الدعاء'],'Profil':['Profile','我的','சுயவிவரம்','الملف'],'Kemajuan':['Progress','进度','முன்னேற்றம்','التقدم'],'Pilihan':['Options','选项','விருப்பங்கள்','الخيارات'],'Navigasi utama':['Main navigation','主导航','முதன்மை வழிசெலுத்தல்','التنقل الرئيسي'],
'Suasana':['Time of day','时段','பொழுது','وقت اليوم'],'Ikut waktu':['Follow my clock','跟随时间','நேரப்படி','حسب الوقت'],'Pagi':['Morning','早晨','காலை','الصباح'],'Tengah hari':['Afternoon','中午','நண்பகல்','الظهيرة'],'Petang':['Evening','傍晚','மாலை','المساء'],'Malam':['Night','夜晚','இரவு','الليل'],
'Tetamu':['Guest','访客','விருந்தினர்','ضيف'],'Tahap {n}':['Level {n}','等级 {n}','நிலை {n}','المستوى {n}'],'{n} mata':['{n} points','{n} 分','{n} புள்ளிகள்','{n} نقطة'],'Tuntut {n} mata':['Claim {n} points','领取 {n} 分','{n} புள்ளிகள் பெறு','احصل على {n} نقطة'],'Sudah dituntut':['Claimed','已领取','பெறப்பட்டது','تم الاستلام'],
'{n} mata lagi ke Tahap {m}':['{n} more points to Level {m}','再得 {n} 分升到等级 {m}','நிலை {m}-க்கு இன்னும் {n} புள்ளிகள்','بقيت {n} نقطة للمستوى {m}'],
'Tonton tiga posisi solat hingga habis':['Watch three prayer positions to the end','完整观看三个礼拜姿势','மூன்று தொழுகை நிலைகளை முழுமையாகப் பாருங்கள்','شاهد ثلاثة من أوضاع الصلاة حتى النهاية'],'Baca penerangan satu posisi':['Read the explanation of one position','阅读一个姿势的说明','ஒரு நிலையின் விளக்கத்தைப் படியுங்கள்','اقرأ شرح وضع واحد'],'Ikut satu solat penuh hingga salam':['Follow one full prayer to the salam','跟随一次完整礼拜直至出拜','ஸலாம் வரை ஒரு முழுத் தொழுகையைப் பின்பற்றுங்கள்','اتبع صلاة كاملة حتى التسليم'],
'Misi bertukar setiap hari. Mata hanya untuk menjejak pembelajaran anda dalam aplikasi ini.':['Missions reset every day. Points only track your learning in this app.','任务每天更新。积分仅用于记录您在本应用中的学习。','பணிகள் தினமும் புதுப்பிக்கப்படும். புள்ளிகள் இந்தச் செயலியில் உங்கள் கற்றலைக் கண்காணிக்க மட்டுமே.','تتجدد المهام كل يوم. النقاط لمتابعة تعلّمك في هذا التطبيق فقط.'],
'Istiqamah tujuh hari':['Seven steady days','坚持七天','ஏழு நாள் தொடர்ச்சி','استقامة سبعة أيام'],'{n} hari berturut-turut':['{n} days in a row','连续 {n} 天','தொடர்ந்து {n} நாட்கள்','{n} أيام متتالية'],'Belajar {n} hari berturut-turut':['Learn {n} days in a row','连续学习 {n} 天','தொடர்ந்து {n} நாட்கள் கற்கவும்','تعلّم {n} أيام متتالية'],
'Langkah pertama':['First step','第一步','முதல் படி','الخطوة الأولى'],'Tonton satu posisi hingga habis':['Watch one position to the end','完整观看一个姿势','ஒரு நிலையை முழுமையாகப் பாருங்கள்','شاهد وضعًا واحدًا حتى النهاية'],'Sepuluh posisi':['Ten positions','十个姿势','பத்து நிலைகள்','عشرة أوضاع'],'Tonton kesemua 10 posisi solat':['Watch all 10 prayer positions','观看全部 10 个礼拜姿势','10 தொழுகை நிலைகளையும் பாருங்கள்','شاهد أوضاع الصلاة العشرة كلها'],
'Solat pertama':['First prayer','第一次礼拜','முதல் தொழுகை','الصلاة الأولى'],'Lima waktu':['Five prayers','五番礼拜','ஐவேளை','الصلوات الخمس'],'Ikut solat penuh bagi kelima-lima waktu':['Follow the full prayer for all five times','跟随五个时间的完整礼拜','ஐந்து வேளைகளின் முழுத் தொழுகையையும் பின்பற்றுங்கள்','اتبع الصلاة كاملة للأوقات الخمسة'],
'Telekung':['Prayer garment','礼拜罩袍','தொழுகை அங்கி','لباس الصلاة'],'Baju Melayu dan songkok':['Baju Melayu and songkok','马来服和宋谷帽','பாஜு மெலாயு, சொங்கோக்','الزي الملايوي والسونكوك'],
'Pilih tempat untuk mod Belajar Solat. Lobi kekal di Masjidil Haram.':['Choose the place for Learn Prayer. The lobby stays at Masjid al-Haram.','选择学习礼拜的地点。大厅始终在禁寺。','தொழுகை கற்கும் இடத்தைத் தேர்ந்தெடுக்கவும். முகப்பு மஸ்ஜிதுல் ஹராமிலேயே இருக்கும்.','اختر مكان تعلّم الصلاة. تبقى الشاشة الرئيسية في المسجد الحرام.'],
'Masjidil Haram':['Masjid al-Haram','禁寺','மஸ்ஜிதுல் ஹராம்','المسجد الحرام'],'Menghadap Kaabah':['Facing the Kaaba','面向克尔白','கஃபாவை நோக்கி','مستقبل الكعبة'],'Dewan solat':['Prayer hall','礼拜大殿','தொழுகை மண்டபம்','قاعة الصلاة'],'Masjid 3D dengan mihrab':['3D mosque with a mihrab','带米哈拉布的 3D 清真寺','மிஹ்ராப் கொண்ட 3D பள்ளிவாசல்','مسجد ثلاثي الأبعاد بمحراب'],
'Paparan':['Display','显示','காட்சி','العرض'],'Automatik':['Automatic','自动','தானியங்கி','تلقائي'],'Ringan':['Light','轻量','இலகு','خفيف'],'Pilih Ringan jika telefon terasa panas atau tersangkut.':['Choose Light if your phone gets hot or stutters.','如果手机发热或卡顿，请选择轻量。','தொலைபேசி சூடானால் அல்லது தடைபட்டால் இலகு என்பதைத் தேர்ந்தெடுக்கவும்.','اختر خفيف إذا سخن الهاتف أو تقطّع العرض.'],
'Bahagian al-Quran belum dibuka dalam versi ini.':['The Quran section is not open in this version yet.','此版本尚未开放古兰经部分。','இந்தப் பதிப்பில் குர்ஆன் பகுதி இன்னும் திறக்கப்படவில்லை.','قسم القرآن غير متاح في هذا الإصدار بعد.'],'Doa dalam solat':['Dua in the prayer','礼拜中的祈祷词','தொழுகையில் துஆக்கள்','أدعية الصلاة'],
'Pelayar ini melukis 3D tanpa kad grafik, jadi pergerakan mungkin perlahan. Hidupkan "graphics acceleration" dalam tetapan pelayar, kemudian buka semula pelayar.':['This browser is drawing 3D without the graphics card, so movement may be slow. Turn on "graphics acceleration" in the browser settings, then reopen the browser.','此浏览器未使用显卡绘制 3D，动作可能较慢。请在浏览器设置中开启“图形加速”，然后重新打开浏览器。','இந்த உலாவி கிராபிக்ஸ் கார்டு இல்லாமல் 3D-ஐ வரைகிறது, எனவே அசைவு மெதுவாக இருக்கலாம். உலாவி அமைப்புகளில் "graphics acceleration" ஐ இயக்கி, உலாவியை மீண்டும் திறக்கவும்.','يرسم هذا المتصفح المشاهد ثلاثية الأبعاد دون بطاقة الرسومات، لذلك قد تكون الحركة بطيئة. فعّل "graphics acceleration" في إعدادات المتصفح ثم أعد فتحه.'],
'Nama anda':['Your name','您的名字','உங்கள் பெயர்','اسمك'],'Posisi dipelajari':['Positions learned','已学姿势','கற்ற நிலைகள்','أوضاع متعلَّمة'],'Solat penuh selesai':['Full prayers completed','已完成礼拜','முடித்த தொழுகைகள்','صلوات مكتملة'],'Hari berturut-turut':['Days in a row','连续天数','தொடர் நாட்கள்','أيام متتالية'],'Rekod ini disimpan dalam telefon ini sahaja.':['This record is kept on this phone only.','此记录仅保存在本手机中。','இந்தப் பதிவு இந்தத் தொலைபேசியில் மட்டுமே சேமிக்கப்படும்.','يُحفظ هذا السجل في هذا الهاتف فقط.'],
# ---------- antara muka ----------
'Bahasa':['Language','语言','மொழி','اللغة'],
'Pilih avatar':['Choose avatar','选择人物','உருவத்தைத் தேர்ந்தெடுக்கவும்','اختر الشخصية'],
'Lelaki':['Male','男','ஆண்','رجل'],'Wanita':['Female','女','பெண்','امرأة'],'Lelaki.':['Men.','男性：','ஆண்கள்:','الرجل:'],'Wanita.':['Women.','女性：','பெண்கள்:','المرأة:'],
'Tukar ke malam':['Switch to night','切换到夜晚','இரவுக்கு மாற்று','التبديل إلى الليل'],'Tukar ke siang':['Switch to day','切换到白天','பகலுக்கு மாற்று','التبديل إلى النهار'],
'Kamera':['Camera','镜头','கேமரா','الكاميرا'],'Zum masuk':['Zoom in','放大','பெரிதாக்கு','تكبير'],'Zum keluar':['Zoom out','缩小','சிறிதாக்கு','تصغير'],
'Sudut kamera':['Camera angle','镜头角度','கேமரா கோணம்','زاوية الكاميرا'],'Sudut':['Angle','角度','கோணம்','الزاوية'],'Fokus':['Focus','焦点','கவனம்','التركيز'],
'Depan':['Front','正面','முன்புறம்','الأمام'],'Sisi kanan':['Right side','右侧','வலப்புறம்','الجانب الأيمن'],'Sisi kiri':['Left side','左侧','இடப்புறம்','الجانب الأيسر'],'Belakang':['Back','背面','பின்புறம்','الخلف'],'Atas':['Top','上方','மேலே','الأعلى'],
'Seluruh badan':['Whole body','全身','முழு உடல்','الجسم كله'],'Tangan':['Hands','手','கைகள்','اليدان'],'Telunjuk':['Index finger','食指','ஆட்காட்டி விரல்','السبابة'],'Kaki':['Feet','脚','பாதங்கள்','القدمان'],'Kepala':['Head','头','தலை','الرأس'],
'Uji model 3D':['Test a 3D model','测试 3D 模型','3D மாதிரியைச் சோதி','تجربة نموذج ثلاثي الأبعاد'],'Uji model 3D anda':['Test your 3D model','测试您的 3D 模型','உங்கள் 3D மாதிரியைச் சோதிக்கவும்','جرّب نموذجك ثلاثي الأبعاد'],
'Pilih fail GLB dengan rangka humanoid (Mixamo, Unreal, VRM). Gerakan solat dipindahkan ke model itu. Fail kekal dalam telefon anda.':['Choose a GLB file with a humanoid skeleton (Mixamo, Unreal, VRM). The prayer movements are transferred to it. The file stays on your phone.','选择带有人形骨骼的 GLB 文件（Mixamo、Unreal、VRM）。礼拜动作会转移到该模型。文件只保留在您的手机中。','மனித எலும்புக்கூடு கொண்ட GLB கோப்பைத் தேர்ந்தெடுக்கவும் (Mixamo, Unreal, VRM). தொழுகை அசைவுகள் அந்த மாதிரிக்கு மாற்றப்படும். கோப்பு உங்கள் தொலைபேசியிலேயே இருக்கும்.','اختر ملف GLB بهيكل بشري (Mixamo أو Unreal أو VRM). تُنقل حركات الصلاة إلى ذلك النموذج. يبقى الملف في هاتفك.'],
'Pilih fail GLB':['Choose GLB file','选择 GLB 文件','GLB கோப்பைத் தேர்ந்தெடு','اختر ملف GLB'],
'Buka penerangan':['Open explanation','打开说明','விளக்கத்தைத் திற','افتح الشرح'],'Penerangan':['Explanation','说明','விளக்கம்','الشرح'],'Tutup':['Close','关闭','மூடு','إغلاق'],
'Mod':['Mode','模式','முறை','الوضع'],'Belajar posisi':['Learn positions','学习姿势','நிலைகளைக் கற்க','تعلّم الأوضاع'],'Solat penuh':['Full prayer','完整礼拜','முழுத் தொழுகை','الصلاة كاملة'],
'Kedudukan gerakan':['Movement position','动作进度','அசைவின் நிலை','موضع الحركة'],'Kelajuan':['Speed','速度','வேகம்','السرعة'],'Kelajuan {n} kali':['Speed {n} times','速度 {n} 倍','வேகம் {n} மடங்கு','السرعة {n}×'],
'Posisi sebelum':['Previous position','上一个姿势','முந்தைய நிலை','الوضع السابق'],'Posisi seterusnya':['Next position','下一个姿势','அடுத்த நிலை','الوضع التالي'],'Main':['Play','播放','இயக்கு','تشغيل'],'Berhenti':['Pause','暂停','நிறுத்து','إيقاف'],'Main semula':['Replay','重播','மீண்டும் இயக்கு','إعادة التشغيل'],
'Ulang gerakan ini':['Repeat this movement','重复此动作','இந்த அசைவை மீண்டும் செய்','كرّر هذه الحركة'],'Ikut urutan':['In sequence','按顺序','வரிசையாக','بالتسلسل'],'Posisi solat':['Prayer positions','礼拜姿势','தொழுகை நிலைகள்','أوضاع الصلاة'],
'Memuatkan masjid':['Loading the mosque','正在加载清真寺','பள்ளிவாசல் ஏற்றப்படுகிறது','جارٍ تحميل المسجد'],'Memuatkan avatar':['Loading the avatar','正在加载人物','உருவம் ஏற்றப்படுகிறது','جارٍ تحميل الشخصية'],
'Disahkan':['Verified','已核实','உறுதிசெய்யப்பட்டது','معتمد'],'Dalam semakan':['Under review','审核中','பரிசீலனையில்','قيد المراجعة'],
'Gerakan belum disahkan. Belum boleh dijadikan panduan rasmi.':['This movement is not yet verified. Do not treat it as an official guide yet.','此动作尚未核实，暂不能作为正式指引。','இந்த அசைவு இன்னும் உறுதிசெய்யப்படவில்லை. அதிகாரப்பூர்வ வழிகாட்டியாகக் கொள்ள வேண்டாம்.','هذه الحركة لم تُعتمد بعد، فلا تُتخذ دليلًا رسميًا.'],
'Gerakan sudah disahkan oleh penyemak.':['This movement has been verified by the reviewer.','此动作已由审核者核实。','இந்த அசைவு பரிசீலகரால் உறுதிசெய்யப்பட்டது.','اعتمد المراجع هذه الحركة.'],
'Rujukan:':['Reference:','参考：','மேற்கோள்:','المرجع:'],'muka surat':['page','页码','பக்கம்','الصفحة'],'hingga':['to','至','முதல்','إلى'],
'Pelayar ini tidak menyokong paparan 3D (WebGL 2). Cuba Chrome versi terkini.':['This browser does not support 3D (WebGL 2). Try the latest Chrome.','此浏览器不支持 3D 显示（WebGL 2）。请尝试最新版 Chrome。','இந்த உலாவி 3D காட்சியை (WebGL 2) ஆதரிக்கவில்லை. சமீபத்திய Chrome-ஐ முயலவும்.','هذا المتصفح لا يدعم العرض ثلاثي الأبعاد (WebGL 2). جرّب أحدث إصدار من Chrome.'],
'Model tidak dapat dimuatkan. Semak sambungan internet dan cuba lagi.':['The model could not be loaded. Check your internet connection and try again.','无法加载模型。请检查网络连接后重试。','மாதிரியை ஏற்ற முடியவில்லை. இணைய இணைப்பைச் சரிபார்த்து மீண்டும் முயலவும்.','تعذّر تحميل النموذج. تحقق من الاتصال بالإنترنت وحاول مجددًا.'],
'Paparan 3D terhenti seketika. Muat semula halaman jika tidak kembali.':['The 3D view stopped for a moment. Reload the page if it does not return.','3D 显示暂时中断。若未恢复，请重新加载页面。','3D காட்சி சற்று நின்றது. திரும்பாவிட்டால் பக்கத்தை மீண்டும் ஏற்றவும்.','توقف العرض ثلاثي الأبعاد لحظة. أعد تحميل الصفحة إن لم يعد.'],
'Aplikasi tidak dapat dimuatkan. Semak sambungan internet, kemudian muat semula halaman.':['The app could not be loaded. Check your internet connection, then reload the page.','无法加载应用。请检查网络连接，然后重新加载页面。','செயலியை ஏற்ற முடியவில்லை. இணைய இணைப்பைச் சரிபார்த்து, பக்கத்தை மீண்டும் ஏற்றவும்.','تعذّر تحميل التطبيق. تحقق من الاتصال بالإنترنت ثم أعد تحميل الصفحة.'],
'Avatar 3D menunjukkan posisi solat. Seret untuk memusing, cubit untuk zum.':['A 3D avatar shows the prayer position. Drag to rotate, pinch to zoom.','3D 人物展示礼拜姿势。拖动旋转，双指缩放。','3D உருவம் தொழுகை நிலையைக் காட்டுகிறது. சுழற்ற இழுக்கவும், பெரிதாக்கக் கிள்ளவும்.','شخصية ثلاثية الأبعاد تعرض وضع الصلاة. اسحب للتدوير وقرّب بإصبعين.'],
# ---------- solat penuh ----------
'Waktu':['Prayer time','礼拜时间','தொழுகை நேரம்','الوقت'],'Bacaan':['Recitation','诵读','ஓதல்','القراءة'],'Ringkas':['Short','简短','சுருக்கம்','مختصرة'],'Penuh':['Full','完整','முழுமை','كاملة'],'Cara':['Method','方式','முறை','الطريقة'],
'Ikut selepas suara':['Repeat after the voice','听后跟读','குரலுக்குப் பின் ஓதவும்','ردّد بعد الصوت'],'Dengar sahaja':['Listen only','只听','கேட்க மட்டும்','استماع فقط'],
'Imam untuk ayat al-Quran':['Imam for the Quran verses','古兰经经文的伊玛目','குர்ஆன் வசனங்களுக்கான இமாம்','الإمام لآيات القرآن'],
'Rakaman dari EveryAyah, perlukan internet.':['Recordings from EveryAyah; internet needed.','录音来自 EveryAyah，需要网络。','EveryAyah பதிவுகள்; இணையம் தேவை.','التسجيلات من EveryAyah وتحتاج إلى الإنترنت.'],
'Tamat':['End','结束','முடி','إنهاء'],'Jeda':['Pause','暂停','இடைநிறுத்து','إيقاف مؤقت'],'Sambung':['Continue','继续','தொடர்','متابعة'],
'Mula solat {w}':['Start {w}','开始{w}','{w} தொடங்கு','ابدأ صلاة {w}'],'Ulang solat {w}':['Repeat {w}','重做{w}','{w} மீண்டும்','أعد صلاة {w}'],'Solat {w} selesai.':['{w} completed.','{w}已完成。','{w} முடிந்தது.','اكتملت صلاة {w}.'],
'Rakaat {r} daripada {n}':['Rakaat {r} of {n}','第 {r} 拜，共 {n} 拜','ரக்அத் {r} / {n}','الركعة {r} من {n}'],
'{r} rakaat, kira-kira {m} minit.':['{r} rakaat, about {m} minutes.','{r} 拜，约 {m} 分钟。','{r} ரக்அத், சுமார் {m} நிமிடம்.','عدد الركعات {r}، نحو {m} دقيقة.'],
'Bacaan wajib dan sunat yang pendek.':['Obligatory and short sunnah recitations.','主命与简短的圣行诵读。','கட்டாய மற்றும் சுருக்கமான சுன்னத் ஓதல்கள்.','الأذكار الواجبة وبعض السنن القصيرة.'],
'Dengan iftitah, surah dan selawat penuh.':['With the opening dua, a surah and the full salawat.','包括开端祈祷、一章经文和完整的赞圣词。','தொடக்க துஆ, ஸூரா மற்றும் முழு ஸலவாத்துடன்.','مع دعاء الاستفتاح وسورة والصلاة الإبراهيمية كاملة.'],
'Dengan iftitah, surah, qunut dan selawat penuh.':['With the opening dua, a surah, qunut and the full salawat.','包括开端祈祷、一章经文、古努特和完整的赞圣词。','தொடக்க துஆ, ஸூரா, குனூத் மற்றும் முழு ஸலவாத்துடன்.','مع دعاء الاستفتاح وسورة والقنوت والصلاة الإبراهيمية كاملة.'],
'Gerakan {x} masih dalam semakan.':['The movement for {x} is still under review.','{x}的动作仍在审核中。','{x} அசைவு இன்னும் பரிசீலனையில் உள்ளது.','حركة {x} ما زالت قيد المراجعة.'],
'sujud lelaki':['men’s prostration','男性叩头','ஆண்களின் ஸஜ்தா','سجود الرجل'],
'Dengar':['Listen','请听','கேளுங்கள்','استمع'],'Giliran anda membaca':['Your turn to recite','轮到您诵读','நீங்கள் ஓதும் முறை','دورك في القراءة'],'Baca sekarang':['Recite now','请诵读','இப்போது ஓதுங்கள்','اقرأ الآن'],
'Niat dalam bahasa Melayu':['The intention in Malay','马来语举意','மலாய் மொழியில் நிய்யத்','النية بالملايوية'],'Niat dalam bahasa anda':['Intention in English','中文举意','தமிழில் நிய்யத்','النية بلغتك'],
# ---------- posisi ----------
'Qiyam':['Qiyam','站立（Qiyam）','கியாம்','القيام'],'Berdiri':['Standing','站立','நிற்றல்','القيام'],
'Berdiri tegak menghadap kiblat dan hadirkan niat.':['Stand upright facing the qiblah and bring the intention to mind.','面向克尔白方向站直，并在心中举意。','கிப்லாவை நோக்கி நேராக நின்று நிய்யத்தை மனதில் கொள்ளுங்கள்.','قف معتدلًا مستقبلًا القبلة واستحضر النية.'],
'Berdiri betul bagi yang mampu, menghadap kiblat.':['Stand properly if you are able, facing the qiblah.','有能力者应端正站立，面向克尔白方向。','இயன்றவர் கிப்லாவை நோக்கி நேராக நிற்க வேண்டும்.','يقف القادر معتدلًا مستقبلًا القبلة.'],
'Renggangkan kaki dengan sederhana, kira-kira sejengkal atau sepanjang tapak kaki sendiri.':['Keep the feet moderately apart, about a hand span or the length of your own foot.','双脚适度分开，约一拃或自己脚掌的长度。','பாதங்களை மிதமாக, சுமார் ஒரு சாண் அல்லது உங்கள் பாத நீள அளவு விலக்கி வைக்கவும்.','باعد بين القدمين باعتدال، نحو شبر أو بطول قدمك.'],
'Pandangan ke tempat sujud. Jangan pejamkan mata tanpa keperluan.':['Look at the place of prostration. Do not close your eyes without need.','目视叩头处。无必要不要闭眼。','ஸஜ்தா செய்யும் இடத்தைப் பார்க்கவும். தேவையின்றி கண்களை மூட வேண்டாம்.','انظر إلى موضع السجود، ولا تغمض عينيك بلا حاجة.'],
'Tangan dan kaki dirapatkan.':['Keep the arms and feet close together.','双手和双脚并拢。','கைகளையும் பாதங்களையும் சேர்த்து வைக்கவும்.','تضم اليدين والقدمين.'],
'Takbiratul Ihram':['Opening takbir','入拜大赞','தக்பீரத்துல் இஹ்ராம்','تكبيرة الإحرام'],
'Angkat kedua-dua tangan sambil melafazkan takbir.':['Raise both hands while saying the takbir.','举起双手并念大赞。','தக்பீர் கூறியபடி இரு கைகளையும் உயர்த்தவும்.','ارفع يديك مع التكبير.'],
'Angkat tangan hingga paras bahu atau telinga, dengan hujung ibu jari dekat cuping telinga.':['Raise the hands to shoulder or ear level, with the thumb tips near the earlobes.','双手举至肩或耳的高度，拇指尖靠近耳垂。','கைகளை தோள் அல்லது காது மட்டம் வரை, கட்டைவிரல் நுனி காது மடல் அருகே இருக்குமாறு உயர்த்தவும்.','ارفع اليدين إلى حذو المنكبين أو الأذنين، وطرفا الإبهامين قرب شحمتي الأذنين.'],
'Lafaz takbir mesti didengar sekurang-kurangnya oleh diri sendiri.':['The takbir must be audible at least to yourself.','大赞至少要让自己听到。','தக்பீர் குறைந்தது உங்களுக்காவது கேட்க வேண்டும்.','يجب أن تُسمع نفسك التكبير على الأقل.'],
'Hadirkan niat dalam hati ketika bertakbir.':['Bring the intention to your heart while saying the takbir.','念大赞时在心中举意。','தக்பீர் கூறும்போது நிய்யத்தை மனதில் கொள்ளுங்கள்.','استحضر النية في قلبك عند التكبير.'],
'Dada dan ketiak dibuka.':['Keep the chest and armpits open.','胸部和腋下张开。','மார்பையும் அக்குளையும் விரித்து வைக்கவும்.','يفتح الصدر والإبطين.'],
'Tangan diangkat tanpa mendepang, ketiak dirapatkan.':['Raise the hands without spreading the arms; keep the armpits closed.','举手时不张开双臂，腋下夹紧。','கைகளை அகல விரிக்காமல் உயர்த்தி, அக்குளைச் சேர்த்து வைக்கவும்.','ترفع يديها دون مباعدة، وتضم الإبطين.'],
'Bersedekap':['Folding the hands','抱手','கைகளைக் கட்டுதல்','القبض'],'Semasa membaca al-Fatihah':['While reciting al-Fatihah','诵读法谛哈时','அல்-ஃபாத்திஹா ஓதும்போது','عند قراءة الفاتحة'],
'Turunkan tangan dan letakkan tangan kanan di atas tangan kiri.':['Lower the hands and place the right hand over the left.','放下双手，右手放在左手上。','கைகளை இறக்கி, வலது கையை இடது கை மீது வைக்கவும்.','أنزل يديك وضع اليمنى على اليسرى.'],
'Tapak tangan kanan di atas pergelangan tangan kiri, digenggam sedikit.':['The right palm rests over the left wrist, holding it lightly.','右手掌放在左手腕上，轻轻握住。','வலது உள்ளங்கை இடது மணிக்கட்டின் மீது, லேசாகப் பிடித்தபடி.','الكف اليمنى على رسغ اليسرى مع قبض خفيف.'],
'Letakkan di bawah dada, di atas pusat.':['Place them below the chest, above the navel.','放在胸部以下、肚脐以上。','மார்புக்குக் கீழே, தொப்புளுக்கு மேலே வைக்கவும்.','ضعهما تحت الصدر وفوق السرة.'],
'Pandangan kekal ke tempat sujud.':['Keep looking at the place of prostration.','目光保持在叩头处。','பார்வை ஸஜ்தா செய்யும் இடத்திலேயே இருக்கட்டும்.','يبقى النظر إلى موضع السجود.'],
'Lengan dan ketiak dirapatkan ke badan.':['Keep the arms and armpits close to the body.','手臂和腋下贴近身体。','கைகளையும் அக்குளையும் உடலோடு சேர்த்து வைக்கவும்.','تضم الذراعين والإبطين إلى الجسم.'],
'Rukuk':['Bowing','鞠躬','ருகூ','الركوع'],
'Angkat tangan bertakbir, kemudian bongkok sehingga belakang rata.':['Raise the hands with the takbir, then bow until the back is level.','举手念大赞，然后鞠躬至背部平直。','தக்பீர் கூறி கைகளை உயர்த்தி, முதுகு சமமாகும் வரை குனியவும்.','ارفع يديك مكبرًا ثم انحنِ حتى يستوي الظهر.'],
'Bertakbir sambil mengangkat tangan separas telinga.':['Say the takbir while raising the hands to ear level.','念大赞并把双手举至耳朵高度。','கைகளைக் காது மட்டத்திற்கு உயர்த்தியபடி தக்பீர் கூறவும்.','كبّر مع رفع اليدين إلى حذو الأذنين.'],
'Pegang lutut dengan jari direnggangkan. Lutut lurus.':['Hold the knees with the fingers spread. Keep the knees straight.','手指分开握住膝盖。双膝伸直。','விரல்களை விரித்து முழங்கால்களைப் பிடிக்கவும். முழங்கால்கள் நேராக இருக்கட்டும்.','اقبض الركبتين مفرّجًا الأصابع، والركبتان مستقيمتان.'],
'Belakang dan kepala selari: tidak terlalu menunduk, tidak mendongak.':['Back and head in line: not bent too low, not raised.','背与头成一线：不过低，也不抬起。','முதுகும் தலையும் ஒரே நேர்கோட்டில்: அதிகம் குனியவும் வேண்டாம், நிமிரவும் வேண்டாம்.','الظهر والرأس على استواء: لا يخفض كثيرًا ولا يرفع.'],
'Berhenti seketika (tomakninah). Ini wajib.':['Pause for a moment (tomakninah). This is obligatory.','稍作停顿（宁静）。这是必须的。','சிறிது நேரம் நிற்கவும் (துமஃனீனா). இது கட்டாயம்.','توقف لحظة (الطمأنينة)، وهي واجبة.'],
'Iktidal':['Standing up','直立','இஃதிதால்','الاعتدال'],
'Bangun daripada rukuk sambil mengangkat tangan, lalu berdiri tegak.':['Rise from bowing while raising the hands, then stand upright.','从鞠躬中起身并举手，然后站直。','ருகூவிலிருந்து கைகளை உயர்த்தியபடி எழுந்து, நேராக நிற்கவும்.','ارفع من الركوع مع رفع اليدين ثم استوِ قائمًا.'],
'Bangun sambil mengangkat tangan hingga paras telinga, seperti takbiratul ihram.':['Rise while raising the hands to ear level, as in the opening takbir.','起身时双手举至耳朵高度，如入拜大赞。','தக்பீரத்துல் இஹ்ராமைப் போல, கைகளைக் காது மட்டம் வரை உயர்த்தியபடி எழவும்.','ارفع مع رفع اليدين إلى حذو الأذنين كما في تكبيرة الإحرام.'],
'Berdiri tegak, tangan dilepaskan ke sisi.':['Stand upright with the arms released to the sides.','站直，双手自然垂于两侧。','நேராக நின்று, கைகளைப் பக்கவாட்டில் தொங்கவிடவும்.','قف معتدلًا وأرسل اليدين إلى الجانبين.'],
'Sujud':['Prostration','叩头','ஸஜ்தா','السجود'],
'Turun dengan lutut dahulu, kemudian tangan, kemudian dahi.':['Go down with the knees first, then the hands, then the forehead.','先膝盖着地，然后双手，再额头。','முதலில் முழங்கால்கள், பிறகு கைகள், பிறகு நெற்றி என இறங்கவும்.','انزل بالركبتين أولًا ثم اليدين ثم الجبهة.'],
'Tujuh anggota menyentuh lantai: dahi, dua tapak tangan, dua lutut dan hujung jari kedua-dua kaki.':['Seven parts touch the floor: the forehead, both palms, both knees and the toes of both feet.','七个部位着地：额头、双掌、双膝和双脚脚趾。','ஏழு உறுப்புகள் தரையைத் தொட வேண்டும்: நெற்றி, இரு உள்ளங்கைகள், இரு முழங்கால்கள், இரு பாதங்களின் விரல் நுனிகள்.','سبعة أعضاء تلامس الأرض: الجبهة والكفان والركبتان وأطراف أصابع القدمين.'],
'Hidung turut diletakkan bersama dahi.':['The nose is placed down together with the forehead.','鼻子与额头一起着地。','நெற்றியுடன் மூக்கையும் தரையில் வைக்கவும்.','يوضع الأنف مع الجبهة.'],
'Hujung jari kaki dibengkokkan menghadap kiblat.':['The toes are bent to face the qiblah.','脚趾弯曲朝向克尔白。','கால்விரல் நுனிகளை கிப்லாவை நோக்கி வளைக்கவும்.','تُثنى أصابع القدمين نحو القبلة.'],
'Tapak tangan sejajar bahu, jauh sedikit dari muka. Lengan direnggangkan dari badan, siku diangkat dari lantai.':['Palms level with the shoulders, a little away from the face. Arms away from the body, elbows off the floor.','手掌与肩平齐，离脸稍远。手臂离开身体，肘部离地。','உள்ளங்கைகள் தோளுக்கு நேராக, முகத்திலிருந்து சற்று விலகி. கைகள் உடலிலிருந்து விலகி, முழங்கைகள் தரையிலிருந்து உயர்ந்து இருக்கும்.','الكفان حذو المنكبين بعيدتان قليلًا عن الوجه. الذراعان متباعدتان عن الجسم والمرفقان مرفوعان عن الأرض.'],
'Tapak tangan di sisi muka. Lengan dan lutut dirapatkan ke badan.':['Palms beside the face. Arms and knees kept close to the body.','手掌放在脸旁。手臂和膝盖贴近身体。','உள்ளங்கைகள் முகத்தின் பக்கத்தில். கைகளும் முழங்கால்களும் உடலோடு சேர்ந்து இருக்கும்.','الكفان بجانب الوجه. تضم الذراعين والركبتين إلى الجسم.'],
'Duduk Antara Dua Sujud':['Sitting between two prostrations','两次叩头之间的坐','இரு ஸஜ்தாக்களுக்கு இடையே அமர்தல்','الجلوس بين السجدتين'],'Iftirasy':['Iftirash','铺坐（Iftirash）','இஃப்திராஷ்','الافتراش'],
'Duduk di atas tapak kaki kiri, tapak kaki kanan ditegakkan.':['Sit on the left foot with the right foot upright.','坐在左脚上，右脚竖立。','இடது பாதத்தின் மீது அமர்ந்து, வலது பாதத்தை நிமிர்த்தி வைக்கவும்.','اجلس على القدم اليسرى وانصب اليمنى.'],
'Duduk di atas tapak kaki kiri.':['Sit on the left foot.','坐在左脚上。','இடது பாதத்தின் மீது அமரவும்.','اجلس على القدم اليسرى.'],
'Tegakkan kaki kanan dengan hujung jari menghadap kiblat.':['Keep the right foot upright with the toes facing the qiblah.','竖立右脚，脚趾朝向克尔白。','வலது பாதத்தை நிமிர்த்தி, விரல் நுனிகள் கிப்லாவை நோக்கி இருக்கட்டும்.','انصب القدم اليمنى وأصابعها نحو القبلة.'],
'Letakkan tapak tangan di penjuru lutut. Hujung jari tidak melebihi lutut.':['Place the palms at the edge of the knees. The fingertips do not go past the knees.','手掌放在膝盖边缘，指尖不超过膝盖。','உள்ளங்கைகளை முழங்கால் ஓரத்தில் வைக்கவும். விரல் நுனிகள் முழங்காலைத் தாண்டக் கூடாது.','ضع الكفين عند طرف الركبتين دون أن تتجاوز الأصابع الركبتين.'],
'Tahiyat Awal':['First tashahhud','初坐作证词','முதல் அத்தஹிய்யாத்','التشهد الأول'],
'Duduk iftirasy, angkat jari telunjuk kanan ketika menyebut “illallah”.':['Sit in iftirash and raise the right index finger when saying “illallah”.','铺坐，念到“illallah”时抬起右手食指。','இஃப்திராஷ் முறையில் அமர்ந்து, “இல்லல்லாஹ்” எனும்போது வலது ஆட்காட்டி விரலை உயர்த்தவும்.','اجلس مفترشًا وارفع سبابتك اليمنى عند قول «إلا الله».'],
'Duduk seperti duduk antara dua sujud.':['Sit as you do between the two prostrations.','如两次叩头之间那样坐。','இரு ஸஜ்தாக்களுக்கு இடையே அமர்வது போல அமரவும்.','اجلس كالجلوس بين السجدتين.'],
'Tangan kiri di atas paha kiri. Tangan kanan di atas paha kanan dengan jari digenggam.':['Left hand on the left thigh. Right hand on the right thigh with the fingers closed.','左手放在左大腿上。右手放在右大腿上，手指握起。','இடது கை இடது தொடை மீது. வலது கை விரல்களை மடக்கி வலது தொடை மீது.','اليد اليسرى على الفخذ اليسرى، واليمنى على اليمنى مقبوضة الأصابع.'],
'Angkat jari telunjuk ketika “illallah”.':['Raise the index finger at “illallah”.','念到“illallah”时抬起食指。','“இல்லல்லாஹ்” எனும்போது ஆட்காட்டி விரலை உயர்த்தவும்.','ارفع السبابة عند «إلا الله».'],
'Pandangan pada jari telunjuk.':['Look at the index finger.','目视食指。','பார்வை ஆட்காட்டி விரலில் இருக்கட்டும்.','النظر إلى السبابة.'],
'Tahiyat Akhir':['Final tashahhud','末坐作证词','இறுதி அத்தஹிய்யாத்','التشهد الأخير'],'Tawarruk':['Tawarruk','侧坐（Tawarruk）','தவர்ருக்','التورك'],
'Punggung di lantai, kaki kiri di bawah kaki kanan.':['Buttocks on the floor, left foot under the right leg.','臀部着地，左脚放在右腿下。','பிட்டம் தரையில், இடது பாதம் வலது காலுக்குக் கீழே.','المقعدة على الأرض والقدم اليسرى تحت الساق اليمنى.'],
'Letakkan punggung di lantai.':['Place the buttocks on the floor.','臀部坐在地上。','பிட்டத்தைத் தரையில் வைக்கவும்.','ضع المقعدة على الأرض.'],
'Masukkan kaki kiri ke bawah kaki kanan. Kaki kanan ditegakkan.':['Slide the left foot under the right leg. Keep the right foot upright.','把左脚伸到右腿下。右脚竖立。','இடது பாதத்தை வலது காலுக்குக் கீழே நுழைக்கவும். வலது பாதத்தை நிமிர்த்தி வைக்கவும்.','أدخل القدم اليسرى تحت الساق اليمنى وانصب القدم اليمنى.'],
'Tangan dan jari sama seperti tahiyat awal.':['Hands and fingers are the same as in the first tashahhud.','手和手指与初坐相同。','கைகளும் விரல்களும் முதல் அத்தஹிய்யாத் போலவே.','اليدان والأصابع كما في التشهد الأول.'],
'Yang tidak mampu boleh duduk dengan cara yang lebih mudah.':['Those who are unable may sit in an easier way.','无能力者可以用更容易的方式坐。','இயலாதவர் எளிதான முறையில் அமரலாம்.','من لا يستطيع يجلس بما يتيسر له.'],
'Salam':['Salam','色兰','ஸலாம்','السلام'],'Rukun (salam pertama)':['Pillar (first salam)','要素（第一次色兰）','ருக்ன் (முதல் ஸலாம்)','ركن (التسليمة الأولى)'],
'Palingkan muka ke kanan, kemudian ke kiri.':['Turn the face to the right, then to the left.','脸转向右边，然后转向左边。','முகத்தை வலப்புறம், பிறகு இடப்புறம் திருப்பவும்.','التفت يمينًا ثم يسارًا.'],
'Mula menghadap kiblat, kemudian paling ke kanan sehingga pipi kanan nampak dari belakang.':['Begin facing the qibla, then turn right until the right cheek can be seen from behind.','先面向克尔白方向，然后向右转，直到从后面能看到右脸颊。','கிப்லாவை நோக்கித் தொடங்கி, வலது கன்னம் பின்னாலிருந்து தெரியும் வரை வலப்புறம் திரும்பவும்.','ابدأ مستقبلًا القبلة ثم التفت يمينًا حتى يُرى خدك الأيمن من الخلف.'],
'Salam kedua: paling ke kiri. Hukumnya sunat.':['Second salam: turn to the left. It is sunnah.','第二次色兰：转向左边。属于圣行。','இரண்டாம் ஸலாம்: இடப்புறம் திரும்பவும். இது சுன்னத்.','التسليمة الثانية: التفت يسارًا، وهي سنة.'],
'Rukun':['Pillar','要素','ருக்ன்','ركن'],'Sunat':['Sunnah','圣行','சுன்னத்','سنة'],
}
if __name__=='__main__':
    baca=lambda f:json.load(open(H+'/data/'+f,encoding='utf8'));P,S=baca('posisi.json'),baca('solat.json');lama={}
    try:lama=baca('bahasa.json')['teks']
    except FileNotFoundError:pass
    if len(sys.argv)>1:K,A=json.load(open(sys.argv[1],encoding='utf8'));lama.update({k:[*v[:3],A.get(k,v[3] if len(v)>3 else '')] for k,v in K.items()})
    perlu=[n for n,_ in S['waktu'].values()]+[v[2] for k,v in S['bacaan'].items() if v[2] and not k.startswith('niat_')]+[v[2] for k,v in S['bacaan'].items() if k.startswith('niat_ar')]
    for u in S['urutan'].values():perlu+=[y for x in u for y in(x[2],*x[5:6]) if y]
    maksud={v[2] for v in S['bacaan'].values()}
    keluar=dict(T);tiada=[]
    for k in dict.fromkeys(perlu):
        if k in keluar:continue
        if k in lama:keluar[k]=lama[k]
        else:tiada.append(k)
    def teks(o,k=''):
        if isinstance(o,dict):
            for a,b in o.items():
                if a not in('id','klip','url','tarikh','sumber','muka','disahkan_oleh','perkara','status','penerbit','urutan','selepas'):yield from teks(b,a)
        elif isinstance(o,list):
            for b in o:yield from teks(b,k)
        elif isinstance(o,str) and o:yield o
    tiada+=[x for x in dict.fromkeys(teks(P['posisi'])) if x not in keluar]
    kosong=[k for k,v in keluar.items() if len(v)!=4 or not all(v[:3]) or not(v[3] or k in maksud)]
    if tiada or kosong:sys.exit(f'Tiada terjemahan: {tiada}\nTidak lengkap: {kosong}')
    json.dump({'versi':1,'bahasa':[['ms','Bahasa Melayu'],['en','English'],['zh','中文'],['ta','தமிழ்'],['ar','العربية']],'teks':keluar},open(H+'/data/bahasa.json','w',encoding='utf8'),ensure_ascii=False,separators=(',',':'));print(len(keluar),'teks,',os.path.getsize(H+'/data/bahasa.json')//1024,'KB')
