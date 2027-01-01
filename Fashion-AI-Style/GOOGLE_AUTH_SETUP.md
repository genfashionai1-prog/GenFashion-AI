# إضافة Google Authentication إلى GenFashion AI

## 📋 نظرة عامة
تم تثبيت Google OAuth بنجاح! يمكن الآن للمستخدمين تسجيل الدخول باستخدام حساباتهم على Google.

---

## 1️⃣ إنشاء Google OAuth App

### الخطوة 1: الذهاب إلى Google Cloud Console
1. اذهب إلى [Google Cloud Console](https://console.cloud.google.com/)
2. سجل دخول بحسابك على Google
3. أنشئ مشروع جديد أو اختر مشروع موجود

### الخطوة 2: تفعيل Google+ API
1. اذهب إلى **APIs & Services**
2. انقر على **+ ENABLE APIS AND SERVICES**
3. ابحث عن **Google+ API**
4. انقر **Enable**

### الخطوة 3: إنشاء OAuth 2.0 Credentials
1. اذهب إلى **APIs & Services → Credentials**
2. انقر على **+ CREATE CREDENTIALS**
3. اختر **OAuth client ID**
4. اختر **Web application**
5. أضف **Authorized redirect URIs**:
   ```
   https://zndshavzwszifrlqowqo.supabase.co/auth/v1/callback
   ```

### الخطوة 4: نسخ البيانات
ستحصل على:
- **Client ID**: `xxx.apps.googleusercontent.com`
- **Client Secret**: `xxx`

---

## 2️⃣ تفعيل Google في Supabase

### الخطوة 1: الذهاب إلى Supabase Authentication
1. اذهب إلى [Supabase Dashboard](https://app.supabase.com)
2. اختر مشروعك
3. اذهب إلى **Authentication → Providers**

### الخطوة 2: تفعيل Google
1. ابحث عن **Google**
2. انقر على **Enable**
3. ضع البيانات:
   - **Client ID**: (من Google Cloud)
   - **Client Secret**: (من Google Cloud)
4. انقر **Save**

---

## 3️⃣ تكوين البيانات البيئية

في ملف `.env.local` الخاص بك، تأكد من وجود:

```env
# Supabase
SUPABASE_URL=https://zndshavzwszifrlqowqo.supabase.co
SUPABASE_KEY=sb_publishable_pw9QmveNGi1kFhPuhkOR8w_g9rarR05
SUPABASE_SERVICE_KEY=eyJhbGc...

# API
VITE_API_URL=http://localhost:5000

# Google (اختياري - إذا كنت تريد تخزين البيانات)
GOOGLE_CLIENT_ID=xxx.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=xxx
```

---

## 4️⃣ استخدام Google Sign-in

### في Frontend (React)

#### مثال 1: زر Google Sign-in بسيط
```tsx
import { AuthService } from "@/server/lib/auth-service";

export function GoogleSignInButton() {
  const handleGoogleSignIn = async () => {
    const result = await AuthService.signInWithGoogle();
    
    if (result.success) {
      console.log("✅ تم بدء تسجيل الدخول عبر Google");
      // سيتم إعادة التوجيه إلى Google login
    } else {
      console.error("❌ خطأ:", result.error?.message);
    }
  };

  return (
    <button 
      onClick={handleGoogleSignIn}
      className="bg-white text-gray-700 px-6 py-2 rounded-lg border border-gray-300"
    >
      📧 تسجيل الدخول عبر Google
    </button>
  );
}
```

#### مثال 2: صفحة تسجيل دخول كاملة
```tsx
import { useState } from "react";
import { AuthService } from "@/server/lib/auth-service";

export function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const handleEmailLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    
    const result = await AuthService.signIn(email, password);
    
    if (result.success) {
      console.log("✅ تم تسجيل الدخول!");
      // أعد التوجيه إلى الصفحة الرئيسية
    } else {
      console.error("❌ خطأ:", result.error?.message);
    }
    
    setLoading(false);
  };

  const handleGoogleLogin = async () => {
    setLoading(true);
    const result = await AuthService.signInWithGoogle();
    
    if (!result.success) {
      console.error("❌ خطأ:", result.error?.message);
      setLoading(false);
    }
    // سيتم إعادة التوجيه تلقائياً
  };

  return (
    <div className="max-w-md mx-auto p-6">
      <h1 className="text-2xl font-bold mb-6">تسجيل الدخول</h1>

      {/* Email Login Form */}
      <form onSubmit={handleEmailLogin} className="mb-6">
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="البريد الإلكتروني"
          className="w-full px-4 py-2 border rounded-lg mb-4"
          required
        />
        
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="كلمة المرور"
          className="w-full px-4 py-2 border rounded-lg mb-4"
          required
        />

        <button
          type="submit"
          disabled={loading}
          className="w-full bg-blue-600 text-white py-2 rounded-lg"
        >
          {loading ? "جاري..." : "دخول"}
        </button>
      </form>

      {/* Divider */}
      <div className="flex items-center my-6">
        <div className="flex-1 border-t"></div>
        <span className="px-4 text-gray-500">أو</span>
        <div className="flex-1 border-t"></div>
      </div>

      {/* Google Login */}
      <button
        onClick={handleGoogleLogin}
        disabled={loading}
        className="w-full bg-white border border-gray-300 text-gray-700 py-2 rounded-lg flex items-center justify-center gap-2"
      >
        <img 
          src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth_providers/google.svg"
          alt="Google"
          className="w-5 h-5"
        />
        {loading ? "جاري..." : "تسجيل الدخول عبر Google"}
      </button>

      <p className="text-center mt-4 text-sm text-gray-600">
        ليس لديك حساب؟{" "}
        <a href="/signup" className="text-blue-600 hover:underline">
          إنشاء حساب
        </a>
      </p>
    </div>
  );
}
```

---

## 5️⃣ API Routes

### Endpoint للـ Google Callback
في `server/routes.new.ts`:

```typescript
import express from "express";
import { AuthService } from "@/server/lib/auth-service";
import { database } from "@/server/supabase";

const router = express.Router();

/**
 * Google OAuth Callback
 * GET /auth/google/callback
 */
router.get("/auth/google/callback", async (req, res) => {
  try {
    // Get session from Supabase
    const result = await AuthService.handleGoogleCallback();

    if (!result.success) {
      return res.status(400).json({
        error: result.error?.message || "Google authentication failed"
      });
    }

    const user = result.data.user;

    // Check if user exists in our database
    const { data: existingUser } = await database.select("users", {
      column: "email",
      value: user.email
    });

    if (!existingUser || existingUser.length === 0) {
      // Create new user
      await database.insert("users", {
        auth_id: user.id,
        email: user.email,
        full_name: user.user_metadata?.full_name,
        avatar_url: user.user_metadata?.avatar_url,
        role: "customer"
      });
    }

    // Return session token
    res.json({
      success: true,
      user: result.data.user,
      session: result.data.session,
      message: "✅ تم تسجيل الدخول عبر Google بنجاح!"
    });

  } catch (error) {
    console.error("Google callback error:", error);
    res.status(500).json({
      error: "خطأ في معالجة callback"
    });
  }
});

/**
 * Sign out user
 * POST /auth/logout
 */
router.post("/auth/logout", async (req, res) => {
  try {
    const result = await AuthService.signOut();

    if (!result.success) {
      return res.status(400).json({
        error: result.error?.message
      });
    }

    res.json({
      success: true,
      message: "✅ تم تسجيل الخروج بنجاح!"
    });

  } catch (error) {
    res.status(500).json({
      error: "خطأ في تسجيل الخروج"
    });
  }
});

/**
 * Get current user
 * GET /auth/me
 */
router.get("/auth/me", async (req, res) => {
  try {
    const user = await AuthService.getCurrentUser();

    if (!user) {
      return res.status(401).json({
        error: "No user logged in"
      });
    }

    res.json({
      success: true,
      user
    });

  } catch (error) {
    res.status(500).json({
      error: "خطأ في جلب بيانات المستخدم"
    });
  }
});

export default router;
```

---

## 6️⃣ اختبار الاتصال

### تشغيل خادم التطوير
```bash
npm run dev
```

### اختبار تسجيل الدخول
1. افتح المتصفح
2. اذهب إلى `http://localhost:5000`
3. انقر على زر "تسجيل الدخول عبر Google"
4. أكمل عملية تسجيل الدخول
5. ستتم إعادة التوجيه إلى `/auth/google/callback`

---

## 7️⃣ استكشاف الأخطاء

### خطأ: "Client not authenticated"
**السبب:** لم يتم تفعيل Google في Supabase بشكل صحيح
**الحل:** تحقق من بيانات Client ID و Client Secret في Supabase

### خطأ: "Redirect URI mismatch"
**السبب:** الـ URL المستخدم لا يطابق ما هو مسجل في Google Cloud
**الحل:** تأكد من تسجيل الـ URL الصحيح في Google Cloud Console

### خطأ: "Invalid client"
**السبب:** Client ID أو Client Secret غير صحيح
**الحل:** تحقق من البيانات مرة أخرى في Google Cloud Console

### الجلسة لم تُحفظ
**السبب:** قد يكون هناك مشكلة في SESSION_SECRET
**الحل:** تأكد من وجود SESSION_SECRET في `.env.local`

---

## 8️⃣ الميزات المتقدمة

### التحقق من البريد الإلكتروني
بمجرد تسجيل الدخول عبر Google، يكون البريد الإلكتروني مُتحقق منه افتراضياً.

### تخزين معلومات Google
المعلومات التالية تُحفظ تلقائياً:
- البريد الإلكتروني
- الاسم الكامل
- الصورة الرمزية
- معرف المستخدم

### إعادة ربط الحساب
يمكن ربط عدة حسابات بنفس البريد الإلكتروني.

---

## 9️⃣ أفضل الممارسات

✅ **افعل:**
- استخدم HTTPS في الإنتاج
- احفظ معرف جلسة المستخدم آمناً
- تحقق من صحة البيانات على الخادم
- استخدم Refresh Tokens

❌ **لا تفعل:**
- لا تشارك Client Secret مع الـ Frontend
- لا تخزن tokens في localStorage بدون تشفير
- لا تثق في بيانات المستخدم من الـ Frontend مباشرة

---

## 🔟 الخطوات التالية

1. ✅ تم تثبيت الحزم
2. ✅ تم تحديث AuthService
3. ⏭️ **التالي:** إنشاء Google App
4. ⏭️ **التالي:** تفعيل Google في Supabase
5. ⏭️ **التالي:** اختبار تسجيل الدخول
6. ⏭️ **التالي:** نشر التطبيق

---

## 📚 موارد مفيدة

- [Google Cloud Console](https://console.cloud.google.com/)
- [Supabase Google Auth](https://supabase.com/docs/guides/auth/social-login/auth-google)
- [OAuth 2.0 Documentation](https://developers.google.com/identity/protocols/oauth2)
- [Google Sign-In for Web](https://developers.google.com/identity/sign-in/web)

---

**تم الإعداد! ابدأ باستخدام Google Sign-in الآن! 🚀**
