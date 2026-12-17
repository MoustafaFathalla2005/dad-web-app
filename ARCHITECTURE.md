# بيان | تنظيم المشروع

## الواجهة
- `public/app.js` نقطة تشغيل الواجهة وإدارة حالة الصفحة والنوافذ. ما زالت بعض الشاشات القديمة معرفة هنا.
- `public/features/help/` دليل الأدوار والصفحات والتنسيق. تعتمد القائمة والدليل على قاعدة عرض موحدة في `navigation.js`. يُستخدم الرابط العام `/#about` دون أسماء أو بيانات حسابات في الرابط.
- `public/features/community/` عرض الشكاوى ووسائل التواصل والتحويل.
- `public/features/exams/` ترتيب النماذج واستعادة الإجابات والتحليلات.
- `public/features/study/` البحث وقراءة النص من PDF عند الطلب.
- `public/shared/html.js` ترميز النصوص قبل إدراجها في HTML.

## البيانات
- `public/core.js` قواعد النطاق والتقييم المشتركة بين العرض والخادم.
- `api/school.js` معالجة الطلبات والمصادقة والتحقق من الصلاحيات والحفظ. يتولى `api/_community.js` تحديد أصحاب الشكاوى ومستلميها وإعدادات الإدارة.
- `supabase/` تغييرات قاعدة البيانات المرقمة. لا تنفذ ملفات الترحيل مجددًا عند تشغيل الواجهة.
- `server.js` خادم التطوير. مجلدات الأصول المسموح بها محددة صراحة فيه. ينبغي إضافة أي مجلد واجهة جديد إلى المسارات المسموحة واختباره محليًا.

## التحقق من التغييرات
شغّل `npm ci` ثم `npm run build` و`npm test` و`npm run test:db`. تتطلب اختبارات المتصفح Python وPlaywright وChromium. شغّل `python tests/refresh.py` للأدوار والروابط، و`python tests/journey.py` للحفظ والشكاوى والتواصل، و`python tests/camera.py` للكاميرا التجريبية. عند إضافة صفحة حدّد صلاحياتها على الخادم أولًا ثم راجع قائمة التنقل والدليل مع كل دور.
## Admissions and mobile experience

Apply supabase/011_admissions.sql before deploying the admission routes. Public course listings expose only opted-in teachers and the primary teacher by default. api/_admissions.js validates requests and derives staff scope from the signed-in account. Keep request details out of school snapshots. Confirmation sets an appointment and does not enroll a student or send a message.

public/features/admissions separates the public form from the staff queue. public/features/experience contains appearance, installation and progress controls. The service worker caches only public static assets. Keep API calls and private files outside the cache. Test changes with tests/admissions.js, tests/postgres.mjs and tests/journey.py.
