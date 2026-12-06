-- «tech» تصنيفٌ دخل مع دورة كلود (هجرة 0003) ولم يُضَف إلى CATS، ولا
-- تُرجعه mapCompToCat من أي كفاية. فكان أثره ثلاثة:
--   · بطاقة الدورة تعرض «undefined» مكان التصنيف،
--   · بطاقة المدرب تعرض المفتاح الإنجليزي «tech» خامًا،
--   · والأهم: recommendedFor ترشّح بحسب تصنيفات الفجوة، وما من كفايةٍ
--     تُفضي إلى «tech» — فدورة كلود لا تُرشَّح لأحدٍ أبدًا، ولا تظهر في
--     «برامج مقترحة من الكتالوج» في تحليل الاحتياج.
-- و«digital» (المهارات الرقمية) تصنيفٌ قائم، وكفايةُ digital تُفضي
-- إليه، فتصير الدورة مرئيةً للترشيح بدل أن تُضاف فئةٌ لا يبلغها أحد.
UPDATE meta SET v = CAST(v AS INTEGER) + 1 WHERE k='seq';
UPDATE rows SET data = json_set(data, '$.cat', 'digital'),
  ver = ver + 1, seq = (SELECT CAST(v AS INTEGER) FROM meta WHERE k='seq'),
  at = '2026-12-06T15:45:00Z', by = 'seed'
WHERE col='libs' AND id='L_claude' AND json_extract(data,'$.cat')='tech';

UPDATE meta SET v = CAST(v AS INTEGER) + 1 WHERE k='seq';
UPDATE rows SET data = json_set(data, '$.cats', json('["digital"]')),
  ver = ver + 1, seq = (SELECT CAST(v AS INTEGER) FROM meta WHERE k='seq'),
  at = '2026-12-06T15:45:00Z', by = 'seed'
WHERE col='trainers' AND id='t_sulaiman' AND json_extract(data,'$.cats')='["tech"]';
