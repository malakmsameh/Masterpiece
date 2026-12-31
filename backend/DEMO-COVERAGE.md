# تغطية اختبار ديمو طبخة

اختُبرت الإدارة والميزات السابقة على `tabkha_demo_2` عبر المنفذ `8097`. اختبار Stripe الأخير تم على الديمو المعزول عبر المنفذ `8096`. الحالات أدناه تفرّق بين التجربة من المتصفح واختبار طلبات الخادم.

| الميزة والصفحة | الإجراء | الطلبات تحت `/api` | الصلاحية | التغطية |
| --- | --- | --- | --- | --- |
| سجل الأكل · يوم صحي | تسجيل من وصفة أو بالغرام، تعديل الوجبتين وقراءة الإجمالي | `GET/POST /user/food-logs`، `PATCH/DELETE /user/food-logs/{id}` | حساب مستخدم | المتصفح واختبارات Laravel. تغطية القيم المحفوظة وتغيير الحصص |
| الأهداف · الملف الشخصي | حفظ الهدف وحده، حساب التقديرات، واستخدام الحصة المقترحة | `PATCH /user`، `POST /user/nutrition-goals/preview` | حساب مستخدم | المتصفح واختبارات Laravel. تغطية الأهلية والمدخلات المرفوضة |
| الخطط · مخطط الوجبات | معاينة، تبديل، تعديل حصة، حفظ والتحقق من التواريخ | `GET /user/weekly-planner`، `PUT /user/weekly-planner/preferences`، `POST /user/weekly-planner/preview`، `/user/meal-plans` | حساب مستخدم، والتلقائي حسب أهلية الحساب | المتصفح واختبارات Laravel. جُرّب مسار الحساسية والبديل اليدوي |
| الإدارة · المكوّنات | عرض المرجع والقيم، تعديل السعرات، والتحقق من إزالة المرجع | `GET/PUT /admin/ingredients/{id}` | مسؤول | متصفح بعرض موبايل، عربي وإنجليزي، وفتح وإغلاق بالكيبورد |
| الإدارة · الوصفات | مسودة، معاينة الترجمتين، مراجعة، اعتماد ونشر | `POST /admin/recipes`، `GET /admin/recipes/{id}/translations`، `PUT /admin/recipes/{id}/translations/{locale}`، `POST …/{locale}/submit` و`approve`، `PATCH /admin/recipes/{id}`، `GET /recipes/{id}` | مسؤول للإدارة، عامة للوصفة المنشورة بلغتها المعتمدة | دورة كاملة من المتصفح وظهور الوصفة باللغتين. رفض النشر المبكر والصلاحيات عبر API |
| الميّ · المتتبع | إضافة، قراءة، وحذف | `GET/POST /user/water-logs`، `DELETE /user/water-logs/{id}` | حساب مستخدم | اختبار حي عبر API |
| الصيام · المؤقت | بدء، قراءة الحالة، رفض الجلسة المكررة، وإنهاء | `GET/POST /user/fasting/sessions`، `PATCH /user/fasting/sessions/{id}/finish` | حساب مستخدم | اختبار حي عبر API واختبار حالة المؤقت في Laravel |
| المفضلة · وصفاتي المحفوظة | إضافة، قراءة، وإزالة | `GET /user/favorites`، `POST/DELETE /user/favorites/{recipe}` | حساب مستخدم | اختبار حي عبر API |
| مساعد ومنشئ الوصفات | حدود الاستخدام، التوليد، والبحث | `GET /ai-recipes/quota`، `POST /ai-recipes/generate`، `POST /recipe-assistant/search` | المنشئ متاح للزائر ضمن الحصة، والمساعد لحساب مستخدم | الحصة من API حي. التوليد والبحث واختبارات أعطال المزوّد من Laravel بردود مزوّد محاكية |
| المجتمع · المشاركات | نشر سؤال أو نصيحة، إضافة رد، قراءته وحذفه | `GET /community/posts`، `GET /community/posts/{post}/replies`، `POST/DELETE /user/community/posts/…` | عامة للقراءة، حساب للكتابة، والمالك للحذف | اختبار حي عبر API |
| الاشتراكات · الخطط والدفع | اختيار شهري، Stripe Checkout، تأكيد الدفع ووصول webhook | `GET /test-billing/plans`، `POST /user/test-billing/checkout` و`verify`، `POST /test-billing/webhook` | عامة للأسعار، حساب للدفع، وتوقيع Stripe للـwebhook | Stripe Sandbox في متصفح Codex. تفعّل Plus، ووصلت أحداث الدفع والاشتراك برد `204` |
