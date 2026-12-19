/* إعدادات الموقع
   BACKEND_URL: رابط تطبيق الويب من Google Apps Script (ينتهي بـ /exec).
   اتركيه فارغاً للعمل في الوضع المحلي (للتجربة فقط: البيانات تبقى على هذا الجهاز).
   لا تضعي هنا أي رمز سري: رمز المعلمة محفوظ في خصائص السكربت على خادم Google فقط. */
window.APP_CONFIG = {
  BACKEND_URL: "https://script.google.com/macros/s/AKfycbzu-50VvvvclDz0boSGTmACfrlPpj6q3sR2ianzA2BRVW8-yNaavhU4q_G9sSCIKOFgXg/exec",
  APP_VERSION: "2.0.0",
  TEACHER_NAME: "عالية اليامي",
  SCHOOL_NAME: "المتوسطة السابعة والستون بمكة المكرمة",
  SYNC_INTERVAL_MS: 20000,
  CHALLENGE_PASS_ALL: true   // اجتياز التحدي يتطلب تحقق المعايير الأربعة
};
