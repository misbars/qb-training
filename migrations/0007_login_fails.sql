-- محاولات الدخول الفاشلة لكل حسابٍ ومصدر، ومحاولات تغيير كلمة المرور
-- (ip = 'pwchange'). القفل يُحسب على الحساب من هذا المصدر وحده، فلا يقفل
-- غريبٌ حسابَ أحدٍ على صاحبه. وللحساب سقفٌ عام أوسع في جدول auth.
CREATE TABLE IF NOT EXISTS login_fails(user_id TEXT NOT NULL, ip TEXT NOT NULL, fails INTEGER NOT NULL DEFAULT 0, locked_until INTEGER NOT NULL DEFAULT 0, PRIMARY KEY(user_id, ip));
