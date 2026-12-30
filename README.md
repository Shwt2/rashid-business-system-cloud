# RASHID BUSINESS SYSTEM

منظومة الإدارة التجارية والمبيعات المتكاملة — واجهة عربية (`RTL`) متجاوبة بنفس التصميم والهوية، مبنية باستخدام **React + Vite + TypeScript + Vanilla CSS** مع **Firebase Auth** و**Cloud Firestore** وقواعد أمان صارمة لعزل بيانات كل متجر (`firestore.rules`).

## المزايا
- **لوحة التحكم:** مؤشرات الأداء الثماني (اليوم / هذا الشهر / هذا العام)، مخطط المبيعات والمشتريات الأسبوعي (السبت – الجمعة)، الوصول السريع، آخر العمليات، وتنبيهات المخزون.
- **عزل كامل للمتاجر (`Multi-tenant Isolation`):** كل متجر له مساحة عمل مستقلة داخل `stores/{storeId}` مع قواعد أمان تمنع وصول أي مستخدم خارج أعضاء المتجر.
- **نظام صلاحيات (`RBAC`):** أدوار `مالك المتجر`، `مدير المتجر`، `كاشير`، `محاسب`، و`مسؤول مخزون` مع صلاحيات تفصيلية ودعوات مرتبطة بالبريد الإلكتروني المؤكد.
- **الوحدات التشغيلية:** نقطة البيع والمرتجعات، المنتجات والمخزون، المشتريات والموردون، العملاء والديون، الإدارة المالية، التقارير والإحصائيات، والنسخ الاحتياطي (`JSON`).

## التشغيل المحلي
```bash
npm install
cp .env.example .env.local # ثم أدخل إعدادات Firebase
npm run dev
```

## النشر على Firebase Hosting + Firestore
```bash
npx -y firebase-tools@latest login:ci --no-localhost
npx -y firebase-tools@latest use <YOUR_PROJECT_ID>
npm run build
npx -y firebase-tools@latest deploy --only hosting,firestore,auth --non-interactive
```

## النشر التلقائي عبر GitHub Actions
يحتوي المستودع على ملف `.github/workflows/deploy.yml` الذي:
1. ينشر تلقائياً إلى **GitHub Pages** عند كل push إلى `main`.
2. ينشر تلقائياً إلى **Firebase Hosting + Firestore Rules + Auth** بمجرد إضافة أسرار المشروع في **Settings → Secrets and variables → Actions**:
   - `FIREBASE_TOKEN`
   - `VITE_FIREBASE_API_KEY`
   - `VITE_FIREBASE_AUTH_DOMAIN`
   - `VITE_FIREBASE_PROJECT_ID`
   - `VITE_FIREBASE_STORAGE_BUCKET`
   - `VITE_FIREBASE_MESSAGING_SENDER_ID`
   - `VITE_FIREBASE_APP_ID`
