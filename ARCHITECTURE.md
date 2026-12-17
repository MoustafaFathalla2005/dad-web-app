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

## Recovery, health and learning tools

Migration 012 attaches booking rows to each new daily snapshot. Previous snapshots predate that archive. tests/restore.sql checks the latest snapshot using temporary tables and rolls back. These copies share the source database. Keep independent encrypted exports as well. The admin screen checks snapshot freshness and integrity while open. Server 5xx events log only the status.

Attendance QR codes expire after two minutes. Matching a code only preselects a row in the current group. The existing roll endpoint persists the reviewed register. Invitations identify the student receiving a discretionary discount. Verify the booking and eligibility before applying the discount. No automated payouts.

The family summary uses the last seven Cairo dates. Student coaching uses local text retrieval on missed questions after closure and grading. The separate adaptive practice session changes level after each answer and writes no exam grades.

## Account preferences

Apply 013_personal_menu before deploying. Authenticated menu requests use the validated session principal, including secondary teacher and assistant IDs. Store only section/page IDs and a compact flag. Page visibility is checked again when rendering shortcuts. The logo and palette are public identity data updated through the admin endpoint. Browser credential suggestions are ultimately controlled by the device. Keep the native password field, and test manual typing on desktop and touch before changing its behavior.

## Library, previews and session refresh

Apply migration 014 before deployment for per-reader notification dismissal. The library uses signed 2.4 MB parts in the existing private file store. Only an admin publishes resources. Removing a listing does not erase the underlying parts. Retain referenced data for backups and review unused parts before reclaiming storage.

The demo credentials only select a preview mode. Normal administrator verification and any configured MFA are required before issuing an isolated preview session. No admin session is issued for previews. Preview edits reset on reload.

Same-tab refresh consumes the temporary route and page binding from sessionStorage and requires the matching server-validated HttpOnly cookie. The password field is available after a manual username step. Browser credential prompts remain browser-controlled.
