-- سَنَد: مساعد المنصة. جدولان خارج «rows» عمدًا: لا تصلهما المزامنة ولا الترشيح ولا النسخ الاحتياطي.
-- المحادثة لصاحبها وحده، و«إنهاء» يحذف صفّها. والاستهلاك أرقامٌ بلا نص.
CREATE TABLE IF NOT EXISTS sanad_chats(user_id TEXT PRIMARY KEY, msgs TEXT NOT NULL DEFAULT '[]', at INTEGER NOT NULL DEFAULT 0);
CREATE TABLE IF NOT EXISTS sanad_usage(day TEXT NOT NULL, user_id TEXT NOT NULL, n INTEGER NOT NULL DEFAULT 0, neurons INTEGER NOT NULL DEFAULT 0, lite INTEGER NOT NULL DEFAULT 0, PRIMARY KEY(day, user_id));
