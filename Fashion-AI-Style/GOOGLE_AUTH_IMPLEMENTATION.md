# Google Authentication Setup - ملخص التثبيت

## ✅ تم إضافة Google Authentication

تم تثبيت نظام المصادقة الكامل عبر Google في مشروع GenFashion AI.

---

## 📁 الملفات المضافة/المحدثة

### 1. خدمات المصادقة
- **[server/lib/auth-service.ts](server/lib/auth-service.ts)** ✅ محدث
  - دالة `signInWithGoogle()`
  - دالة `handleGoogleCallback()`
  - دالة `getOrCreateOAuthUser()`
  - دوال مصادقة أخرى (تسجيل، دخول، إعادة تعيين كلمة المرور)

### 2. Routes API
- **[server/routes/auth.ts](server/routes/auth.ts)** ✅ جديد
  - `POST /api/auth/google` - بدء تسجيل الدخول
  - `GET /auth/google/callback` - معالجة الـ callback
  - `POST /api/auth/register` - التسجيل بالبريد الإلكتروني
  - `POST /api/auth/login` - تسجيل الدخول
  - `POST /api/auth/logout` - تسجيل الخروج
  - `GET /api/auth/me` - الحصول على بيانات المستخدم

### 3. Frontend Examples
- **[client/src/lib/auth-examples.tsx](client/src/lib/auth-examples.tsx)** ✅ جديد
  - React Components (زر Google، صفحة تسجيل)
  - React Hooks (`useAuth()`)
  - Fetch API examples

### 4. Documentation
- **[GOOGLE_AUTH_SETUP.md](GOOGLE_AUTH_SETUP.md)** ✅ جديد
  - دليل شامل لـ Google OAuth
  - أمثلة الاستخدام
  - استكشاف الأخطاء

---

## 🚀 بدء سريع

### الخطوة 1: إنشاء Google App
1. اذهب إلى [Google Cloud Console](https://console.cloud.google.com/)
2. أنشئ مشروع جديد
3. فعّل Google+ API
4. أنشئ OAuth 2.0 Credentials
5. أضف Redirect URI: `https://zndshavzwszifrlqowqo.supabase.co/auth/v1/callback`

### الخطوة 2: تفعيل Google في Supabase
1. اذهب إلى [Supabase Dashboard](https://app.supabase.com)
2. اختر مشروعك
3. اذهب إلى **Authentication → Providers**
4. فعّل Google وأضف البيانات من Google Cloud

### الخطوة 3: تحديث Route Handler
في `server/index.ts` أضف:

```typescript
import { registerAuthRoutes } from "./routes/auth";

// ... بعد إنشاء app

registerAuthRoutes(app);
```

### الخطوة 4: استخدم في Frontend
```tsx
import { GoogleSignInButton } from "@/lib/auth-examples";

export function LoginComponent() {
  return (
    <div>
      <h1>تسجيل الدخول</h1>
      <GoogleSignInButton />
    </div>
  );
}
```

---

## 📊 API Endpoints

### مصادقة عامة
```bash
POST   /api/auth/register        # تسجيل جديد
POST   /api/auth/login           # تسجيل دخول
POST   /api/auth/logout          # تسجيل خروج
GET    /api/auth/me              # بيانات المستخدم
```

### Google OAuth
```bash
POST   /api/auth/google          # بدء Google Sign-in
GET    /auth/google/callback     # معالجة الـ callback
```

### إدارة الحساب
```bash
POST   /api/auth/reset-password      # إعادة تعيين كلمة المرور
POST   /api/auth/update-password     # تحديث كلمة المرور
POST   /api/auth/avatar              # رفع صورة ملف شخصي
PATCH  /api/users/:id                # تحديث البيانات الشخصية
GET    /api/users/:id                # الحصول على بيانات المستخدم
```

---

## 🔄 تدفق المصادقة

```
1. المستخدم ينقر على "تسجيل الدخول عبر Google"
   ↓
2. يتم استدعاء POST /api/auth/google
   ↓
3. يتم إعادة التوجيه إلى صفحة تسجيل Google
   ↓
4. المستخدم يسجل دخوله
   ↓
5. Google يعيد التوجيه إلى /auth/google/callback
   ↓
6. يتم التحقق من البيانات وإنشاء user record
   ↓
7. يتم إعادة التوجيه إلى /dashboard
```

---

## 💾 جداول قاعدة البيانات

تأكد من وجود هذا الجدول في Supabase:

```sql
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  auth_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT UNIQUE NOT NULL,
  full_name TEXT,
  avatar_url TEXT,
  phone TEXT,
  role TEXT DEFAULT 'customer',
  created_at TIMESTAMP DEFAULT now(),
  updated_at TIMESTAMP DEFAULT now()
);
```

---

## ⚙️ متغيرات البيئة

تأكد من وجود هذه المتغيرات في `.env.local`:

```env
# Supabase
SUPABASE_URL=https://zndshavzwszifrlqowqo.supabase.co
SUPABASE_KEY=sb_publishable_...
SUPABASE_SERVICE_KEY=eyJhbGc...

# API
VITE_API_URL=http://localhost:5000

# Node
NODE_ENV=development
```

---

## 🎯 الخطوات التالية

- [ ] إنشاء Google OAuth App
- [ ] تفعيل Google في Supabase
- [ ] تسجيل Redirect URIs
- [ ] تحديث `server/index.ts` مع `registerAuthRoutes()`
- [ ] اختبار تسجيل الدخول عبر Google
- [ ] إضافة Middleware للمصادقة (اختياري)
- [ ] تفعيل RLS Policies (اختياري)

---

## 🐛 استكشاف الأخطاء الشائعة

### "Redirect URI mismatch"
**الحل:** تأكد من تسجيل الـ URI الصحيح في Google Cloud Console

### "Client not authenticated"
**الحل:** تحقق من أن Google مفعّل في Supabase مع البيانات الصحيحة

### "User not found after callback"
**الحل:** تأكد من وجود جدول `users` وأن RLS غير مفعّل أو مسموح بالإدراج

### "No session found"
**الحل:** تأكد من أن Supabase معدّ بشكل صحيح والـ auth enabled

---

## 📖 مراجع مفيدة

- [Google OAuth Documentation](https://developers.google.com/identity/protocols/oauth2)
- [Supabase Auth Guide](https://supabase.com/docs/guides/auth)
- [Google Cloud Console](https://console.cloud.google.com/)
- [Supabase Dashboard](https://app.supabase.com)

---

## ✨ ميزات المصادقة

✅ Google OAuth Sign-in
✅ Email/Password Authentication
✅ Password Reset
✅ User Profile Management
✅ Avatar Upload
✅ Role-based Access (Customer, Admin)
✅ Session Management
✅ Database Integration

---

**🎉 تم الإعداد! ابدأ باستخدام Google Auth الآن!**
