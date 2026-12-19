/* ================= المسارات التدريبية ================= */
// المحتوى من «دليل المسار التدريبي للقيادات ١٤٤٨هـ». كل محور: دورة مجانية خارجية (معرفة) + حلقة صوتية (اتجاه) + بطاقة تطبيق (مهارة).
// الساعات: مدة الدورة مقرّبة لأقرب نصف ساعة للأسفل، وتُحتسب بعد اعتماد مدير التدريب لشهادة الإتمام.
const TR_SEED = {
  // الصفة لا تُسنِد مسارًا بعد أن صارت المسارات ستةً بالقسم والمستوى:
  // كان كل رئيسٍ يُضاف تلقائيًا إلى مسار القيادات، فيجد نفسه في مسارين —
  // مساره الحقيقي ومسارٌ من بذرةٍ لا تخصّه. الإسناد الآن صريحٌ لكل مسار.
  id: 'leaders', roles: [], title: 'مسار القيادات', cat: 'lead',
  audience: 'المدير العام ومساعده، ومديرو الإدارات، ورؤساء الأقسام والوحدات، وعميدة المعهد ووكيلاتها',
  intro: 'عشرة محاور في القيادة والاستراتيجية والأداء والحوكمة والموارد البشرية والمال والقرار والشراكات والجودة والبيانات. لكل محور دورة مجانية، وحلقة صوتية، وتطبيق عملي قصير يُنجز في جلسة واحدة على عمل قائم في إدارتك.',
  start: { q: 'في واقع إدارتك اليوم، أين يظهر أثر قيادتك بوضوح؟ وما التغيير الذي لو تحقّق على يدك لكان أنفع لفريقك وللمستفيدين؟', f: ['ممارسة أعتز بها', 'جانب أريد تطويره', 'علامة سأعرف بها أني تقدمت'] },
  axes: [
    { n: 1, t: 'قيادة الفريق', s: 'وتوزيع الصلاحيات وتفويض المهام', q: 'هل يعرف كل من يرتبط بك ما المطلوب منه، وما يقرره بنفسه، ومتى يرجع إليك؟',
      c: { name: 'مهارات القيادة', pf: 'منصة دروب', url: 'https://lms.doroob.sa/courses/Doroob/DRB-EL-W02-027-LSPM-00-AR-2nd-03/2017/about', dur: 'ساعتان', h: 2, note: 'التسجيل للسعوديين، والدخول عبر نفاذ.', tip: 'المهمّ فيها: أساليب القيادة وبناء الفرق والتواصل لتوجيه الأعضاء، وتدوين ما يناسب مستوى مسؤوليتك الحالية.' },
      p: { src: 'إذاعة بوصلة', t: 'كيف تكون إداري ناجح؟', dur: 'ساعة و58 دقيقة', why: 'لنتبنّى القناعة بأن الإدارة صنعة تُتعلَّم وتُمارس.', yt: 'jdTscR0DDlY' },
      k: { t: 'مصفوفة تفويض لقرار متكرر', intro: 'أختار قرارًا أو مهمة تتكرر في عملي، وأوزّع أدوارها بين من يرتبط بي، مع تحديد ما يُفوَّض وما يبقى لاعتمادي.',
        steps: ['أكتب القرار أو المهمة المتكررة، ومن يشارك فيها اليوم.', 'أحدد ما يُفوَّض كاملًا، وما يُنفَّذ ثم يُعرض عليّ، وما يبقى لي.', 'أكتب جملة التكليف: المطلوب والموعد ومتى يرجع إليّ صاحب المهمة.'],
        ex: 'المهمة: اعتماد طلبات الإجازات الاعتيادية. تُفوَّض إلى رئيس القسم كاملة ضمن الأنظمة، ويُرفع إليّ ما يتجاوز الحد المعتمد. صيغة التكليف: «أرجو اعتماد الطلبات الاعتيادية خلال يوم عمل، وإبلاغي بما يخرج عن الحد المعتمد».',
        f: ['النتيجة المطلوبة والموعد', 'ما أفوّضه ولمن', 'ما يبقى لاعتمادي', 'جملة التكليف'] } },
    { n: 2, t: 'التخطيط الاستراتيجي', s: 'وربط أولويات الإدارة بأهداف الجمعية', q: 'ما أولويات إدارتك هذه السنة، وهل يعرف فريقك أي هدف استراتيجي يخدمه كل نشاط؟',
      c: { name: 'التخطيط الاستراتيجي', pf: 'منصة سديم', url: 'https://sdeem.org/courses/10', dur: 'ساعة و52 دقيقة', h: 1.5, tip: 'المهمّ فيها: مراحل بناء الخطة وطريقة تحويل الرؤية إلى أهداف ومبادرات، ومقارنتها بخطة إدارتك الحالية.' },
      p: { src: 'إذاعة مختلف', t: 'كيف تكتب استراتيجية ناجحة', dur: 'ساعة و22 دقيقة', why: 'لنرى كيف تُصاغ الاستراتيجية وتُترجم إلى عمل.', yt: 'gmJGA3DJLkM' },
      k: { t: 'خريطة ربط الأولويات بالأهداف', intro: 'أختار ثلاث أولويات لإدارتي أو معهدي وأصل كل واحدة بهدف استراتيجي ومبادرة قائمة.',
        steps: ['أكتب أولويات إدارتي الثلاث لهذا العام.', 'أربط كل أولوية بهدف من أهداف الجمعية أو بهدف الإدارة المعتمد.', 'أحدد المبادرة القائمة التي تخدم الأولوية، أو أكتب الفجوة إن لم توجد.'],
        ex: 'الأولوية: رفع انتظام الطلاب في الحلقات. الهدف المرتبط: جودة المخرجات التعليمية. المبادرة: برنامج متابعة الغياب الأسبوعي. الفجوة: لا يوجد مؤشر شهري يقيس الانتظام.',
        f: ['الأولوية الأولى والهدف', 'الأولوية الثانية والهدف', 'الأولوية الثالثة والهدف', 'فجوة أحتاج إلى سدّها'] } },
    { n: 3, t: 'إدارة الأداء والتخطيط', s: 'ومؤشرات القياس التي تقود القرار', q: 'ما المؤشر الذي يقول لك كل شهر إن إدارتك تسير في الاتجاه الصحيح؟',
      c: { name: 'إدارة الأداء والتخطيط', pf: 'منصة سديم', url: 'https://sdeem.org/courses/2494', dur: '4 ساعات و56 دقيقة', h: 4.5, tip: 'المهمّ فيها: الفرق بين مؤشر المخرجات ومؤشر النتائج، ودورة المتابعة والمراجعة الدورية.' },
      p: { src: 'إذاعة ثمانية', t: 'مع مدير المركز الوطني لقياس أداء الأجهزة العامة «أداء»', dur: 'ساعة و22 دقيقة', why: 'لنرى قياس الأداء من تجربة جهة وطنية.', yt: 'orqMFrHPmFM' },
      k: { t: 'لوحة ثلاثة مؤشرات', intro: 'أختار ثلاثة مؤشرات تعكس عمل إدارتي، وأحدد لكل مؤشر مصدر بياناته ومن يتابعه وكم مرة يُراجع.',
        steps: ['أختار ثلاثة مؤشرات: واحد للجودة وواحد للإنجاز وواحد للمستفيد.', 'أكتب لكل مؤشر: المصدر، والمسؤول، ووتيرة المراجعة.', 'أحدد قيمة مستهدفة معقولة لكل مؤشر خلال الربع القادم.'],
        ex: 'المؤشر: نسبة الطلاب المنتظمين شهريًا. المصدر: سجل الحضور. المسؤول: رئيس قسم الشؤون التعليمية. المراجعة: شهريًا. المستهدف: ارتفاع نقطتين مئويتين.',
        f: ['المؤشر الأول ومصدره', 'المؤشر الثاني ومصدره', 'المؤشر الثالث ومصدره', 'المستهدف ووتيرة المراجعة'] } },
    { n: 4, t: 'الحوكمة والمساءلة', s: 'وضبط الصلاحيات والالتزام بالأنظمة', q: 'لو جاءك السؤال الآن: من يملك قرار كل أمر مهم في إدارتك؟ هل تتطابق الإجابة مع الصلاحيات المعتمدة؟',
      c: { name: 'الحوكمة في القطاع غير الربحي', pf: 'منصة سديم', url: 'https://sdeem.org/courses/2495', dur: '55 دقيقة', h: 0.5, tip: 'المهمّ فيها: مبادئ الحوكمة، والفرق بين دور المجلس ودور الإدارة التنفيذية، وما يخص موقعك منها.' },
      p: { src: 'ذا ستيج', t: 'الحوكمة بين المفهوم والواقع', dur: '51 دقيقة', why: 'لنفهم الفجوة بين النص والتطبيق في الحوكمة.', yt: 'h5dAUWCOVho' },
      k: { t: 'فحص سريع للصلاحيات', intro: 'أختار ثلاثة قرارات متكررة وأطابق بين من يتخذها فعليًا ومن تنص عليه اللوائح المعتمدة.',
        steps: ['أكتب ثلاثة قرارات متكررة في إدارتي.', 'أكتب من يتخذ كل قرار فعليًا، ومن تنص عليه اللائحة.', 'أحدد أي اختلاف، وكيف أعالجه: توضيح، أو تعديل، أو رفع للجهة المختصة.'],
        ex: 'القرار: التعاقد على خدمة صغيرة. الفعلي: رئيس الوحدة. المعتمد: صلاحية ضمن سقف محدد لمدير الإدارة. المعالجة: توضيح السقف لرؤساء الوحدات كتابيًا.',
        f: ['القرار الأول: الفعلي والمعتمد', 'القرار الثاني: الفعلي والمعتمد', 'القرار الثالث: الفعلي والمعتمد', 'معالجة الاختلاف'] } },
    { n: 5, t: 'قيادة الموارد البشرية', s: 'وتنمية الأفراد وتقدير الأداء', q: 'من في فريقك يحتاج إلى فرصة تطوير أو تقدير هذا الشهر؟ وهل يتّضح لك ما يحتاجه كل واحد منهم؟',
      c: { name: 'الموارد البشرية للمدير التنفيذي', pf: 'منصة سديم', url: 'https://sdeem.org/courses/2496', dur: '4 ساعات و34 دقيقة', h: 4.5, tip: 'المهمّ فيها: دور القيادة في الاستقطاب والتطوير وتقييم الأداء، وما هو من مهامك وما هو من مهام إدارة الموارد البشرية.' },
      p: { src: 'ذا ستيج', t: 'الممارسات الحديثة في تقييم الأداء الوظيفي', dur: '40 دقيقة', why: 'لنرى كيف يُقيَّم الأفراد بإنصاف ويُطوَّرون.', yt: 'nKhGZJHJNe0' },
      k: { t: 'خطة تطوير لعضو واحد في فريقي', intro: 'أختار عضوًا من فريقي، وأكتب له هدف تطوير واحدًا وإجراءً محددًا وموعدًا للمراجعة.',
        steps: ['أختار عضوًا في الفريق، وأكتب نقطة قوته وما يحتاج تطويره.', 'أحدد هدفًا واحدًا واقعيًا خلال ثلاثة أشهر.', 'أحدد الإجراء: دورة، أو مهمة جديدة، أو مرافقة، وموعد المراجعة.'],
        ex: 'العضو: رئيس وحدة جديد. الهدف: تحسين متابعة التقارير. الإجراء: دورة في إعداد التقارير ومراجعة تقريره الأول معه بعد شهر.',
        f: ['العضو ونقطة قوته', 'هدف التطوير', 'الإجراء المقترح', 'موعد المراجعة'] } },
    { n: 6, t: 'الإدارة المالية للقيادات', s: 'وقراءة الأداء المالي واتخاذ القرار', q: 'حين يصلك تقرير مالي، هل يتّضح لك منه أين يذهب كل ريال، وماذا يعني ذلك لقراراتك؟',
      c: { name: 'إدارة الأداء المالي للمدير التنفيذي', pf: 'منصة سديم', url: 'https://sdeem.org/courses/2498', dur: 'ساعة و15 دقيقة', h: 1, tip: 'المهمّ فيها: قراءة المؤشرات المالية الأساسية وعلاقة الميزانية بالخطة التشغيلية.' },
      p: { src: 'إذاعة مختلف', t: 'مهارة فهم لغة المال', dur: 'ساعة ودقيقة', why: 'لنألف لغة الأرقام المالية.', yt: 'mpKCotn_d24' },
      k: { t: 'ثلاثة أسئلة على تقريري المالي', intro: 'آخذ آخر تقرير مالي لإدارتي أو معهدي وأكتب ثلاثة أسئلة تكشف ما وراء الأرقام، ومن يجيب عنها.',
        steps: ['أفتح آخر تقرير مالي يخص إدارتي.', 'أكتب ثلاثة أسئلة: أين الانحراف؟ ولماذا؟ وما الأثر على الأولويات؟', 'أحدد من يجيب عن كل سؤال وموعد الإجابة.'],
        ex: 'السؤال: لماذا ارتفع بند الصيانة عن الموازنة؟ المجيب: مشرف الصيانة. الموعد: خلال أسبوع. الأثر: تأجيل بند أقل أولوية.',
        f: ['السؤال الأول ومن يجيب', 'السؤال الثاني ومن يجيب', 'السؤال الثالث ومن يجيب', 'القرار المترتب'] } },
    { n: 7, t: 'اتخاذ القرارات وحل المشكلات', s: 'وتقليب الأمر من زوايا متعددة', q: 'ما القرار المعلّق عندك الآن، وما الزاوية التي لم يُنظر منها إليه بعد؟',
      c: { name: 'اتخاذ القرارات باستخدام القبعات الست', pf: 'منصة سديم', url: 'https://sdeem.org/courses/24', dur: 'ساعة و41 دقيقة', h: 1.5, tip: 'المهمّ فيها: التدرّب على النظر إلى مسألة واحدة من زوايا الحقائق والمشاعر والمخاطر والفرص والبدائل، ثم تعزيزه بالدورة الداعمة في حل المشكلات.',
        extra: { name: 'المهارات الإبداعية في حل المشاكل في مجال الأعمال', pf: 'منصة إدراك', url: 'https://www.edraak.org/programs/course/ps01-v1/' } },
      p: { src: 'إذاعة ثمانية', t: 'كيف ننجو من ورطة القرارات', dur: '33 دقيقة', why: 'لنعرف فخاخ القرار وكيف نتجنبها.', yt: 'gYUMxnSsYao' },
      k: { t: 'قرار معلّق بست زوايا', intro: 'أختار قرارًا معلقًا وأكتب لكل قبعة جملة واحدة، ثم أقرر موعد الحسم.',
        steps: ['أكتب القرار المعلّق في سطر واحد.', 'أكتب جملة لكل قبعة: الحقائق، المشاعر، المخاطر، الفرص، البدائل، الخطوة التالية.', 'أحدد موعد الحسم ومن سيُبلَّغ بالقرار.'],
        ex: 'القرار: تغيير موعد حلقات المساء. الحقائق: الحضور ينخفض بعد المغرب. المخاطر: تعارض مع الأسر. البدائل: تجربة شهر. الحسم: بعد التجربة.',
        f: ['القرار والحقائق', 'المخاطر والفرص', 'البدائل المتاحة', 'موعد الحسم'] } },
    { n: 8, t: 'بناء الشراكات', s: 'وصناعة علاقات تخدم رسالة الجمعية', q: 'من الجهات التي لو شاركتك لتضاعف أثر إدارتك؟ وهل لك معها علاقة منظمة أم اتصال عابر؟',
      c: { name: 'بناء الشراكات الفاعلة', pf: 'منصة سديم', url: 'https://sdeem.org/courses/2497', dur: 'ساعتان و21 دقيقة', h: 2, tip: 'المهمّ فيها: مراحل بناء الشراكة وما يجعلها قائمة على منفعة متبادلة وليست طلبًا من طرف واحد.' },
      p: { src: 'إذاعة مختلف', t: 'لا تدخل شراكة إلا إذا فشلت كل الحلول الأخرى', dur: 'ساعة و56 دقيقة', why: 'لنعرف متى تكون الشراكة قرارًا صائبًا.', yt: 'dsY0_D3u4-c' },
      k: { t: 'خريطة ثلاثة شركاء محتملين', intro: 'أختار ثلاث جهات يمكن أن تدعم عملي، وأكتب ما نقدّمه لكل جهة وما نطلبه منها.',
        steps: ['أكتب ثلاث جهات: واحدة قائمة، وواحدة قريبة، وواحدة جديدة.', 'أكتب لكل جهة: ما نقدمه وما نطلبه.', 'أحدد الخطوة الأولى وموعدها ومن يتولاها.'],
        ex: 'الجهة: مدرسة قريبة. نقدم: ورشة تعريفية بالحلقات. نطلب: قاعة لحلقات المساء. الخطوة: زيارة تعريفية خلال أسبوعين.',
        f: ['الجهة الأولى وما نتبادله', 'الجهة الثانية وما نتبادله', 'الجهة الثالثة وما نتبادله', 'الخطوة الأولى وموعدها'] } },
    { n: 9, t: 'الجودة والتحسين المستمر', s: 'وتحويل الهدر والتكرار إلى إجراءات أفضل', q: 'ما الإجراء الذي يتكرر في إدارتك وتكثر فيه الأخطاء أو إعادة العمل؟ ومن يملك تحسينه؟',
      c: { name: 'إدارة عمليات الأعمال (BPM)', pf: 'منصة إدراك', url: 'https://www.edraak.org/programs/course/business-process-management-v1/', dur: 'مبيّنة في صفحة الدورة', h: null, tip: 'المهمّ فيها: كيف تُرسم العملية وتُقاس ويُحدَّد موضع الهدر فيها قبل اقتراح التحسين.' },
      p: { src: 'إذاعة مختلف', t: 'إدارة الأداء: كيف تقضي على الهدر في عملك', dur: 'ساعة و9 دقائق', why: 'لنقتنع بأن تقليل الهدر مسؤولية قيادية.', yt: 'VI6Fpg2TZj4' },
      k: { t: 'تحسين إجراء واحد خلال شهر', intro: 'أختار إجراءً متكررًا في إدارتي، وأرسم خطواته، وأحدد موضع الهدر وتحسينًا واحدًا قابلًا للتجربة.',
        steps: ['أكتب الإجراء وخطواته الحالية من البداية إلى النهاية.', 'أحدد الخطوة التي تتكرر فيها الأخطاء أو يضيع فيها الوقت.', 'أقترح تحسينًا واحدًا، وأحدد من يجربه ومتى أقيس أثره.'],
        ex: 'الإجراء: استلام طلبات الصيانة. الهدر: الطلب يُكتب ثلاث مرات في ثلاثة أماكن. التحسين: نموذج واحد يصل إلى مشرف الصيانة. القياس: عدد الطلبات المعادة بعد شهر.',
        f: ['الإجراء وخطواته', 'موضع الهدر', 'التحسين المقترح', 'كيف سأقيس الأثر'] } },
    { n: 10, t: 'تحليل البيانات والتقارير', s: 'وقراءة الأرقام قبل اتخاذ القرار', q: 'حين يصلك تقرير، هل يكون سؤالك عن المصدر والفترة والمقارنة، أم يكفيك الرقم الأخير؟',
      c: { name: 'تحليل البيانات في القطاع غير الربحي', pf: 'منصة سديم', url: 'https://sdeem.org/courses/2514', dur: 'ساعتان و35 دقيقة', h: 2.5, tip: 'المهمّ فيها: كيفية قراءة الرسوم والمؤشرات، وإلى الأسئلة التي تكشف ما وراء الرقم.' },
      p: { src: 'ذا ستيج', t: 'كيف يؤثر تحليل البيانات على قرارات المستقبل', dur: '54 دقيقة', why: 'لنرى أثر البيانات في توجيه القرار.', yt: 'yq176Jl3M2I' },
      k: { t: 'خمسة أسئلة على تقرير بين يديّ', intro: 'أختار تقريرًا دوريًا يصلني، وأكتب خمسة أسئلة تكشف ما وراء أرقامه، ومن يجيب عنها.',
        steps: ['أختار تقريرًا دوريًا يصلني هذا الشهر.', 'أكتب خمسة أسئلة: المصدر، الفترة، المقارنة، السبب، القرار المترتب.', 'أرسل الأسئلة لصاحب التقرير، وأحدد موعد الإجابة.'],
        ex: 'التقرير: انتظام الطلاب الشهري. الأسئلة: ما المصدر؟ هل الفترة مقارنة بنفس الشهر من العام الماضي؟ لماذا انخفض فرع دون آخر؟ ما القرار المقترح؟',
        f: ['التقرير ومصدره', 'أهم سؤالين', 'من يجيب وموعده', 'القرار المتوقع'] } }
  ],
  bonus: { t: 'الذكاء الاصطناعي في عملك', s: 'أداة تيسّر العمل ولا تحل محل الإنسان',
    p: { src: 'إذاعة مختلف', t: 'كيف تستفيد من الذكاء الاصطناعي في وظيفتك؟', dur: '54 دقيقة', why: 'لنتعلّم كيف ييسّر الذكاء الاصطناعي عملنا بدل أن نخشاه.', yt: 's_xLA8ab-oU' },
    tryIt: 'إعداد ملخص لتقرير طويل قبل اجتماع، وصياغة مسودة أولى لرسالة أو قرار، وطرح أسئلة يُختبَر بها الرأي قبل اعتماده. ومن المفيد الاحتفاظ بالنتيجة لمقارنتها بما كُتب باليد.',
    rules: ['لا تُدخَل في أي أداة عامة بيانات شخصية أو معلومات سرية أو غير منشورة تخص الجمعية.', 'كل ناتج يُراجَع قبل الاعتماد عليه؛ فالأداة قد تخطئ بثقة.', 'الأدوات المعتمدة في الجمعية تُعرف من إدارتك قبل استخدام أي أداة جديدة.'],
    f: ['المهمة التي جرّبت فيها', 'ما وفّره عليّ', 'ما صحّحته أو غيّرته في الناتج'] }
};
/* المسار صار سجلًّا في قاعدة البيانات لا ثابتًا في الشفرة. وTRACK يُقرأ حيًّا
   من المسار المختار، فبقيت الثلاثون إشارة إليه في هذا الملف كما هي. */
/* المضمّنة: مسار القيادات ومسارات الأدلة الستة. موجودة بلا استيراد،
   وسجلّ قاعدة البيانات يعلو عليها حين يُعدَّل أو يُضاف إليه مشاركون */
const TR_BUILT = Object.assign({ [TR_SEED.id]: TR_SEED },
  typeof TR_GUIDE_DEFS === 'object' && TR_GUIDE_DEFS ? TR_GUIDE_DEFS : {});
function trackById(id) {
  const d = (DB.tracks || []).find(x => x.id === id);
  const base = TR_BUILT[id] || null;
  if (!d) return base;
  const axes = (d.axes && d.axes.length) ? d.axes : ((base || {}).axes || []);
  return Object.assign({}, base || {}, d, { axes });
}
function trAll() {
  const ids = new Set((DB.tracks || []).map(t => t.id)); Object.keys(TR_BUILT).forEach(k => ids.add(k));
  return [...ids].map(trackById).filter(t => t && t.axes && t.axes.length && t.active !== false);
}
function trEligible(u, t) {
  if (!u || u.active === false || !t) return false;
  if ((t.off || []).includes(u.id)) return false;
  if ((t.extra || []).includes(u.id)) return true;
  return (t.roles || []).some(r => (u.roles || []).includes(r));
}
const myTracks = uid => { const u = U(uid); return trAll().filter(t => trEligible(u, t)).sort((a, b) => (b.pin ? 1 : 0) - (a.pin ? 1 : 0)) };
/* مسار التمثّل مثبّتٌ لكل منسوبي الجمعية، فوجوده لا يعني أن مسار الموظف على مسمّاه
   أُسند. كان «بلا مسار» يُحسب بكل المسارات فلا يقع لأحد: بطاقة «أبلغ إدارة التدريب»
   لا تظهر، وقائمة «بلا مسار» عند إدارة التدريب فارغة دائمًا. فيُحسب بالمسار الوظيفي. */
const myJobTracks = uid => myTracks(uid).filter(t => !t.pin);
/* المسار المعروض: ما اختاره المستخدم، وإلا أول مسار يخصّه، وإلا البذرة */
function trCurId() {
  if (S.track && trackById(S.track)) return S.track;
  const m = myTracks(S.me); if (m.length) return m[0].id;
  return TR_SEED.id;
}
Object.defineProperty(typeof window !== 'undefined' ? window : globalThis, 'TRACK',
  { configurable: true, get() { return trackById(trCurId()) || TR_SEED } });

const TR_AX = n => (TRACK.axes || []).find(a => a.n === +n);
const axN = n => n === 1 ? 'محور واحد' : n === 2 ? 'محورين' : n <= 10 ? n + ' محاور' : n + ' محورًا';

/* ---------- البيانات ---------- */
function trConf() { return DB.tracks.find(t => t.id === TRACK.id) || { id: TRACK.id, extra: [], off: [] } }
const isLeader = u => trEligible(u, TRACK);
const trLeaders = () => DB.users.filter(u => inc(u) && isLeader(u));
const trProg = uid => DB.trackprog.find(p => p.userId === uid && p.track === TRACK.id);
function trMine() {
  let p = trProg(S.me);
  if (!p) { p = { id: 'tp_' + S.me + '_' + TRACK.id, userId: S.me, track: TRACK.id, at: nowISO(), start: {}, axes: {}, bonus: {}, final: null }; DB.trackprog.push(p) }
  p.axes = p.axes || {}; p.start = p.start || {}; p.bonus = p.bonus || {};
  return p;
}
function trCert(uid, n) {
  return DB.extreq.filter(x => x.userId === uid && x.track === TRACK.id && +x.axis === +n).sort((a, b) => (b.at || '').localeCompare(a.at || ''))[0] || null;
}
function trAxisState(uid, n) {
  const p = trProg(uid) || { axes: {} }, a = Object.assign({}, (p.axes || {})[n] || {}, (p.acks || {})[n] ? { ack: p.acks[n] } : {});
  const cert = trCert(uid, n);
  const ax = TR_AX(n) || {}, hasPod = !!(ax.p && (ax.p.yt || ax.p.t));
  /* محورٌ بلا دورةٍ خارجية: محاضرةٌ تُسمع هنا، لا شهادةَ تُرفع. كانت
     الدورة مفترضةً في كل محور، فمحورٌ بلا «c» يُسقط الشاشة، وبطاقةُ
     التطبيق لا تُفتح أبدًا لأنها معلّقةٌ على شهادةٍ لا وجود لها. */
  const hasCourse = !!ax.c;
  const course = !hasCourse ? 'none'
    : cert ? (cert.status === 'approved' ? 'done' : cert.status === 'rejected' ? 'rejected' : 'pending') : 'todo';
  const pod = (!hasPod || a.pod) ? 'done' : 'todo', card = a.card && a.card.at ? 'done' : 'todo';
  /* ما يفتح بطاقة التطبيق: الشهادة حيث توجد دورة، وإنهاءُ المحاضرة حيث لا توجد */
  const lock = hasCourse ? course === 'todo' : (hasPod && pod !== 'done');
  const done = (!hasCourse || course === 'done') && pod === 'done' && card === 'done';
  const started = (hasCourse && course !== 'todo') || pod === 'done' || card === 'done' || !!(a.reflect || '').trim();
  return { course, pod, card, done, started, cert, a, hasPod, hasCourse, lock };
}
function trSummary(uid) {
  const st = TRACK.axes.map(x => trAxisState(uid, x.n));
  const done = st.filter(s => s.done).length;
  const anyCourse = st.some(s => s.hasCourse);
  const hours = st.reduce((s, x) => s + (x.course === 'done' ? (+x.cert.hours || 0) : 0), 0);
  const cards = st.filter(s => s.card === 'done').length, pending = st.filter(s => s.course === 'pending').length;
  const next = TRACK.axes.find((x, i) => !st[i].done);
  const p = trProg(uid);
  return { st, done, hours, cards, pending, next, anyCourse, final: p && p.final, started: st.some(s => s.started) || !!(p && Object.values(p.start || {}).some(v => (v || '').trim())) };
}
function trSave(p, what) { commit('trackprog'); if (what) audit('track.' + what, 'trackprog', p.id, TRACK.title) }
function trNotifyUp(subj, body) {
  const u = ME(), m = u && u.managerId && U(u.managerId);
  if (m) notify(m.id, subj, TRACK.title, body, 'عرض البطاقة', 'linemgr:track');
  tmUsers().forEach(t => { if (!m || t.id !== m.id) notify(t.id, subj, TRACK.title, body, 'متابعة المسار', 'trainmgr:trackadm') });
}

/* ---------- عناصر العرض ---------- */
const TR_ST = { done: ['تم', 'tr-ok'], pending: ['بانتظار الاعتماد', 'tr-wait'], rejected: ['مرفوضة، أعد الرفع', 'tr-bad'], todo: ['لم يبدأ', 'tr-todo'] };
const trPill = (label, s) => `<span class="tr-pill ${TR_ST[s][1]}">${s === 'done' ? ico('check') : ''}${label}</span>`;
function trRing(done, total) {
  const pct = Math.round(done / total * 100);
  return `<div class="tr-ring" style="background:conic-gradient(var(--sky) ${pct}%,rgba(255,255,255,.16) 0)"><div><b class="num">${done}</b><span>من ${total}</span></div></div>`;
}
/* ---------- عدّاد المشاهدة ----------
   كان زرّ «أنهيت» إقرارًا من الموظف لا أكثر، والمكتبة في المنصة نفسها
   تعدّ الثواني المُشاهَدة فعلًا وتمنع القفز وتكشف التسريع — حتى إن
   تقرير إدارة التدريب يسم الإقرار الذاتي «غير مُتحقَّق». فالمسار يأخذ
   المحرّك نفسه وبياناته نفسها (DB.progress)، لا محرّكًا موازيًا. */
const TRW = { key: null, yt: null, p: null, prev: null, timer: null, lastCt: null, saved: 0 };
const trLesson = (tid, n) => `trk_${tid}_${n}`;
const trReq = () => +(TRACK.reqPct || DB.settings.requiredPct || 100);
function trWatch(uid, tid, n) {
  const p = getProg(uid, trLesson(tid, n));
  if (!p || !p.dur) return { pct: 0, secs: 0, dur: 0, p };
  return { pct: Math.min(100, coveredSec(p) / Math.ceil(p.dur) * 100), secs: coveredSec(p), dur: p.dur, p };
}
const trMMSS = s => {
  s = Math.max(0, Math.round(s));
  const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60);
  const H = h === 1 ? 'ساعة' : h === 2 ? 'ساعتان' : h <= 10 ? `${h} ساعات` : `${h} ساعة`;
  const M = m === 1 ? 'دقيقة' : m === 2 ? 'دقيقتان' : m <= 10 ? `${m} دقائق` : `${m} دقيقة`;
  return h && m ? `${H} و${M}` : h ? H : M;
};

function trWatchUI(n) {
  const w = trWatch(S.me, TRACK.id, n), req = trReq();
  const bar = document.getElementById('trw_bar'), lab = document.getElementById('trw_lab'), btn = document.getElementById('trw_btn');
  if (bar) bar.style.width = Math.round(w.pct) + '%';
  if (lab) lab.textContent = w.dur
    ? `سمعتَ ${pctT(Math.floor(w.pct))} من ${trMMSS(w.dur)}${w.pct < req ? ` · تُحتسب عند ${pctT(req)}` : ' · اكتملت'}`
    : 'جارٍ قياس المدة…';
  if (btn) { const ok = w.pct >= req; btn.disabled = !ok; btn.textContent = ok ? 'سجّل إتمام المحاضرة' : `تُفتح عند ${pctT(req)}`; }
  /* بلغ الحدّ: يُسجَّل من نفسه، فلا يبقى للإقرار موضع. ولا يُعاد الرسم
     هنا — الرسم يقتل المشغّل والموظف ما زال يسمع؛ تُحدَّث العناصر وحدها. */
  /* trProg تُرجع لا شيء لمن لم يسجّل بعدُ حرفًا في المسار، فكان من يسمع
     المحاضرة أولَ ما يدخل لا يُسجَّل له شيء. trMine تُنشئ السجل. */
  const st = w.pct >= req ? trMine() : trProg(S.me);
  const a = st && (st.axes[n] = st.axes[n] || {});
  if (w.pct >= req && a && !a.pod) {
    a.pod = nowISO(); trSave(st, 'podcast');
    toast('اكتملت المحاضرة', 'احتُسبت لك، وانفتحت بطاقة التطبيق');
    if (btn) btn.outerHTML = `<span class="tr-pill tr-ok">${ico('check')} اكتملت ${fmt(a.pod.slice(0, 10))}</span>`;
    document.querySelectorAll('.tr-step [id^="trk_"]').forEach(el => { el.removeAttribute('disabled') });
    const sub = document.querySelector('[data-act="tr-card"]'); if (sub) { sub.disabled = false; sub.removeAttribute('aria-disabled') }
    const nt = [...document.querySelectorAll('.tr-step .note')].find(x => /تُفتح البطاقة/.test(x.textContent)); if (nt) nt.remove();
  }
}
function trWatchStop() { clearInterval(TRW.timer); TRW.timer = null; TRW.yt = null; TRW.key = null; TRW.prev = null; TRW.lastCt = null }
function trWatchSave(force) {
  if (!TRW.p) return;
  if (!force && Date.now() - TRW.saved < 9000) return;
  TRW.p.updated = nowISO(); TRW.saved = Date.now(); commit('progress');
}
function trEmbedFail(n, msg) {
  const k = `${TRACK.id}|${n}`;
  S._trFail = S._trFail || {}; if (S._trFail[k]) return; S._trFail[k] = 1;
  audit('yt.embed.fail', 'lesson', trLesson(TRACK.id, n), msg || '');
  const a = TR_AX(n) || {};
  tmUsers().forEach(m => notify(m.id, `تعذّر تشغيل محاضرة في «${TRACK.title}»`, `المحور ${n}: ${a.t || ''}`,
    `<p>${esc(msg || '')}</p><p>لا يُحتسب للموظفين تقدّمٌ في هذا المحور حتى يُعالَج السبب: استبدال المقطع، أو السماح بتضمينه من مالك القناة، أو استضافته داخل المنصة.</p>`,
    'فتح المسارات', 'trainmgr:trackadm'));
}
async function trWatchBoot(key, vid, n) {
  const host = document.getElementById('trp_' + key); if (!host) return;
  if (TRW.key === key && TRW.yt && host.querySelector('iframe')) return;
  trWatchStop(); TRW.key = key;
  const prev = getProg(S.me, trLesson(TRACK.id, n));
  const p = ensureProg(S.me, trLesson(TRACK.id, n), (prev && prev.dur) || 0); TRW.p = p;
  try { await ytLoadApi() } catch (e) {
    /* لا إقرارَ ذاتيًّا: الاحتساب داخل المنصة وحدها. وتعذّرُ المشغّل عطلٌ
       في الأداة لا في الموظف، فتُبلَّغ إدارة التدريب ولا يُحمَّل هو وزره. */
    host.innerHTML = `<div class="note warn" style="margin:0">${ico('alert')} تعذّر تشغيل المحاضرة داخل المنصة (${esc(e.message)}). أُبلغت إدارة التدريب، ولا يُحتسب عليك تأخّر هذا المحور حتى يُعالَج.</div>`;
    const l = document.getElementById('trw_lab'); if (l) l.textContent = 'العدّاد متوقف — العطل من المشغّل لا منك';
    trEmbedFail(n, e.message);
    return;
  }
  if (!document.getElementById('trp_' + key)) return;
  const maxRate = +(DB.settings.maxRate || 1);
  TRW.yt = new YT.Player('trp_' + key, { host: 'https://www.youtube-nocookie.com', videoId: vid, width: '100%', height: '100%',
    playerVars: { playsinline: 1, rel: 0, modestbranding: 1, iv_load_policy: 3, enablejsapi: 1, origin: location.origin },
    events: {
      onReady: () => {
        const d = Math.ceil((TRW.yt.getDuration && TRW.yt.getDuration()) || 0);
        if (d > 0 && p.dur !== d) { p.dur = d; trWatchSave(true); audit('lesson.dur.sync', 'lesson', trLesson(TRACK.id, n), `مدة المحاضرة ${d} ث وفق مشغّل يوتيوب`) }
        const pos = p.pos || 0; if (pos > 0.5 && pos < (p.dur || 0) - 1.5) { try { TRW.yt.seekTo(pos, true) } catch (_) {} }
        trWatchUI(n);
        TRW.timer = setInterval(() => {
          const yt = TRW.yt; if (!yt || typeof yt.getCurrentTime !== 'function') return;
          let ct, st; try { ct = yt.getCurrentTime(); st = yt.getPlayerState() } catch (_) { return }
          if (st !== 1) { TRW.prev = null; return }
          try { if (yt.getPlaybackRate() > maxRate + 1e-9) yt.setPlaybackRate(maxRate) } catch (_) {}
          const now = performance.now();
          if (TRW.prev) {
            const dv = ct - TRW.prev.ct, dw = (now - TRW.prev.t) / 1000;
            /* تقدّمُ الفيديو يطابق الزمن الفعلي، وإلا فقفزٌ لا يُحتسب */
            if (dv < -0.25 || dv > dw * maxRate + 1.2) { TRW.prev = { ct, t: now }; TRW.lastCt = null; return }
          }
          TRW.prev = { ct, t: now };
          if (TRW.lastCt != null) for (let s = Math.floor(TRW.lastCt); s < Math.floor(ct); s++) addSecond(p, s);
          TRW.lastCt = ct; p.pos = ct; if (ct > (p.max || 0)) p.max = ct;
          trWatchSave(); trWatchUI(n);
        }, 500);
      },
      onStateChange: e => { if (e.data === 1) { if (!p.startedAt) { p.startedAt = nowISO(); p.plays = (p.plays || 0) + 1 } }
        else { TRW.prev = null; TRW.lastCt = null; trWatchSave(true); trWatchUI(n) } },
      onError: e => { const m = YT_ERR[e.data] || ('خطأ من مشغّل يوتيوب (' + e.data + ')');
        host.innerHTML = `<div class="note warn" style="margin:0">${ico('alert')} ${esc(m)} — أبلغ إدارة التدريب.</div>`;
        audit('yt.embed.fail', 'lesson', trLesson(TRACK.id, n), m); },
    } });
}

function trPodcast(p, key, bare, n) {
  const loaded = S._trPlay === key;
  const w = n != null ? trWatch(S.me, TRACK.id, n) : null, req = trReq();
  if (loaded && p.yt && n != null) setTimeout(() => trWatchBoot(key, p.yt, n), 0);
  const meter = n == null ? '' : `<div class="trw">
    <div class="trw-bar"><i id="trw_bar" style="width:${Math.round(w.pct)}%"></i></div>
    <span class="small muted" id="trw_lab">${w.dur ? `سمعتَ ${pctT(Math.floor(w.pct))} من ${trMMSS(w.dur)}${w.pct < req ? ` · تُحتسب عند ${pctT(req)}` : ' · اكتملت'}` : 'شغّل المحاضرة ليبدأ العدّاد'}</span>
   </div>`;
  return `<div class="tr-pod">${loaded
    ? (p.yt && n != null ? `<div class="tr-yt" id="trp_${key}"></div>`
      : `<div class="tr-yt"><iframe src="https://www.youtube-nocookie.com/embed/${p.yt}?autoplay=1&rel=0" title="${esc(p.t)}" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe></div>`)
    : `<button class="tr-yt tr-yt-off" data-act="tr-play" data-k="${key}" aria-label="تشغيل: ${esc(p.t)}" style="background-image:url(https://i.ytimg.com/vi/${p.yt}/hqdefault.jpg)"><span>${ico('play')}</span></button>`}
   <div class="tr-pod-meta"><span class="small muted">${esc(p.kind || 'حلقة بودكاست')} · ${esc(p.src)}${w && w.dur ? ' · ' + trMMSS(w.dur) : (p.dur ? ' · ' + esc(p.dur) : '')}</span>${bare ? '' : `<b>${esc(p.t)}</b>`}<span class="small">${esc(p.why)}</span>
   ${meter}
   ${n != null ? '' : `<a class="linkbtn" href="https://www.youtube.com/watch?v=${p.yt}" target="_blank" rel="noopener">افتحها في تطبيق يوتيوب ${ico('ext')}</a>`}</div></div>`;
}

/* ---------- صفحة القائد: خريطة المسار ---------- */
function vTrackMap() {
  const u = ME(), sm = trSummary(S.me), p = trProg(S.me) || { start: {} };
  const startDone = Object.values(p.start || {}).some(v => (v || '').trim());
  const all = sm.done === TRACK.axes.length;
  /* مسارٌ محاضراتُه هنا ولا شهادةَ خارجية فيه: خطوتان لا ثلاث، ولا ساعاتٍ تُعرض */
  const steps = sm.anyCourse ? 'ثلاث خطوات' : 'خطوتان';
  const legend = sm.anyCourse
    ? `<span><b>الدورة</b> = المعرفة</span><span><b>الحلقة</b> = القناعة</span><span><b>بطاقة التطبيق</b> = المهارة</span>`
    : `<span><b>المحاضرة</b> = المعرفة</span><span><b>بطاقة التطبيق</b> = الأثر</span>`;
  return `${pg(TRACK.title, TRACK.audience)}
  <div class="card tr-hero${TRACK.pin ? ' tr-hero-pin' : ''}"><div class="tr-hero-t"><h2>${axN(TRACK.axes.length)}، لكل محور ${steps}</h2><p>${esc(TRACK.intro)}</p>
    <div class="tr-legend">${legend}</div></div>
    <div class="tr-hero-s">${trRing(sm.done, TRACK.axes.length)}<div><b>محاور مكتملة</b>${sm.anyCourse
      ? `<span>${arCount(sm.hours, ['ساعة واحدة معتمدة', 'ساعتان معتمدتان', 'ساعات معتمدة', 'ساعة معتمدة'])}</span>${sm.pending ? `<span>${arCount(sm.pending, ['شهادة واحدة بانتظار الاعتماد', 'شهادتان بانتظار الاعتماد', 'شهادات بانتظار الاعتماد', 'شهادة بانتظار الاعتماد'])}</span>` : ''}`
      : `<span>${sm.cards ? arCount(sm.cards, ['بطاقة تطبيق واحدة مرسلة', 'بطاقتا تطبيق مرسلتان', 'بطاقات تطبيق مرسلة', 'بطاقة تطبيق مرسلة']) : 'ما أرسلتَ بطاقة تطبيق بعد'}</span>`}</div></div></div>
  ${startDone ? '' : `<div class="card pad tr-start"><h3>${ico('flag')} قبل ما تبدأ: وقفة مع واقع عملك</h3><p>${esc(TRACK.start.q)}</p>
    <div class="fgrid">${TRACK.start.f.map((l, i) => `<div class="field"><label for="trs_${i}">${l}</label><textarea class="inp" id="trs_${i}" rows="2" maxlength="400">${esc((p.start || {})[i] || '')}</textarea></div>`).join('')}</div>
    <div class="row" style="justify-content:flex-end;margin-top:10px"><button class="btn" data-act="tr-start">احفظ وابدأ المسار</button></div></div>`}
  <div class="tr-grid">${TRACK.axes.map((a, i) => { const s = sm.st[i];
    return `<button class="card tr-ax ${s.done ? 'is-done' : ''} ${sm.next && sm.next.n === a.n && !s.done ? 'is-next' : ''}" data-act="tr-axis" data-n="${a.n}">
      <span class="tr-n num">${String(a.n).padStart(2, '0')}</span><span class="tr-ax-t"><b>${esc(a.t)}</b><span>${esc(a.s)}</span></span>
      <span class="tr-ax-st">${s.hasCourse ? trPill('الدورة', s.course) : ''}${s.hasPod ? trPill(s.hasCourse ? 'الحلقة' : 'المحاضرة', s.pod) : ''}${trPill('التطبيق', s.card)}</span></button>` }).join('')}</div>
  <div class="grid g2" style="margin-top:16px">
   ${!TRACK.bonus ? '' : `<button class="card pad tr-bonus" data-act="tr-axis" data-n="ai"><span class="small muted">حلقة إضافية</span><b>${esc(TRACK.bonus.t)}</b><span class="small">${esc(TRACK.bonus.s)}</span></button>`}
   ${!(TRACK.read && DB.readings.some(r => r.id === TRACK.read.id && inc(r))) ? '' : `<button class="card pad tr-bonus" data-act="openread" data-id="${TRACK.read.id}"><span class="small muted">مادة مصاحبة · قراءة</span><b>${esc(TRACK.read.t)}</b><span class="small">${esc(TRACK.read.s)}</span></button>`}
   <div class="card pad tr-final ${all ? 'ready' : ''}"><b>${ico('award')} بطاقة الإنجاز</b>
    ${sm.final ? `<span>أرسلتها ${fmt(sm.final.at.slice(0, 10))}. جزاك الله خيرًا على ما بذلت.</span>`
      : all ? `<span>أكملت ${axN(TRACK.axes.length)}. بطاقة الإنجاز جاهزة للإرسال إلى رئيسك وإدارة التدريب.</span><button class="btn" data-act="tr-final">أرسل بطاقة الإنجاز</button>`
      : `<span>تنفتح بعد إكمال ${axN(TRACK.axes.length)}. باقي ${TRACK.axes.length - sm.done}.</span>`}</div></div>`;
}

/* ---------- صفحة المحور ---------- */
function vTrackAxis(n) {
  if (n === 'ai') return vTrackBonus();
  const a = TR_AX(n); if (!a) { S.trackAxis = null; return vTrackMap() }
  const st = trAxisState(S.me, a.n), card = (st.a.card || {}), c = a.c;
  const prev = TR_AX(a.n - 1), next = TR_AX(a.n + 1);
  const hasC = st.hasCourse, hasP = st.hasPod, ORD = ['', 'الأولى', 'الثانية', 'الثالثة'];
  const nPod = hasC ? 2 : 1, nCard = (hasC ? 1 : 0) + (hasP ? 1 : 0) + 1;
  const pKind = (a.p && a.p.kind) || 'حلقة';
  const certBlock = st.course === 'done' ? `<div class="note ok">${ico('check')} اعتُمدت شهادتك وأُضيفت <b class="num">${num(st.cert.hours)}</b> ساعة لسجلك.</div>`
    : st.course === 'pending' ? `<div class="note">${ico('clock')} شهادتك عند إدارة التدريب للاعتماد.</div>`
    : `${st.course === 'rejected' ? `<div class="note warn">لم تُعتمد الشهادة: ${esc((st.cert.decisions || []).filter(d => d.action === 'reject').slice(-1).map(d => d.note)[0] || '')}</div>` : ''}<button class="btn" data-act="tr-cert" data-n="${a.n}">${ico('upload')} ارفع شهادة الإتمام</button>`;
  return `<div class="tr-back"><button class="linkbtn" data-act="tr-axis" data-n="">${ico('menu')} خريطة المسار</button></div>
  <div class="tr-axhead"><span class="tr-n num">${String(a.n).padStart(2, '0')}</span><div><h1>${esc(a.t)}</h1><p>${esc(a.s)}</p></div>
   <span class="tr-ax-st">${st.hasCourse ? trPill('الدورة', st.course) : ''}${st.hasPod ? trPill(st.hasCourse ? 'الحلقة' : 'المحاضرة', st.pod) : ''}${trPill('التطبيق', st.card)}</span></div>
  <div class="card pad tr-reflect"><h3>وقفة مع واقع عملك</h3><p>${esc(a.q)}</p><textarea class="inp" id="tr_ref" rows="2" maxlength="600" placeholder="ملاحظتك (اختياري)">${esc(st.a.reflect || '')}</textarea>
   <div class="row" style="justify-content:flex-end;margin-top:8px"><button class="btn sec" data-act="tr-ref" data-n="${a.n}">حفظ</button></div></div>
  ${!hasC ? '' : `<section class="card tr-step tr-step-hero">
   <div class="tr-hero-b"><span class="pattern tr-hero-pat" aria-hidden="true"></span>
    <span class="tr-hero-r">${ico('book')} الخطوة الأولى · المعرفة</span>
    <h3>${esc(c.name)}</h3>
    <div class="tr-hero-m"><span>${esc(c.pf)}</span><span>${esc(c.dur)}</span><span>مجانية</span></div></div>
   <div class="pad">
   <p class="small">${ico('spark')} أثناء التعلم: ${esc(c.tip)}</p>${c.note ? `<p class="small muted">${esc(c.note)}</p>` : ''}
   <ol class="tr-howto"><li>افتح الدورة في ${esc(c.pf)} وسجّل مجانًا.</li><li>أكمل الدورة ونزّل شهادة الإتمام.</li><li>ارفع الشهادة هنا، وتنحسب ساعاتها بعد اعتماد إدارة التدريب.</li></ol>
   ${c.dead ? `<div class="note warn">${ico('alert')} <b>رابط هذه الدورة لم يعد يعمل</b> على ${esc(c.pf)}. أبلغ إدارة التدريب لتضع بديلًا، ولا تُحتسب عليك هذه الخطوة حتى يُستبدل.</div>` : ''}
   <div class="row wrap" style="gap:8px">${c.dead ? '' : `<a class="btn tr-cta" href="${c.url}" target="_blank" rel="noopener">${ico('ext')} افتح الدورة وابدأ</a>`}${certBlock}</div>
   ${!c.extra ? '' : c.extra.dead
     ? `<p class="small muted" style="margin-top:10px">دورة داعمة (اختيارية): ${esc(c.extra.name)} — ${esc(c.extra.pf)} <span style="color:var(--clay,#C36F61)">· رابطها لم يعد يعمل</span></p>`
     : `<p class="small" style="margin-top:10px">دورة داعمة (اختيارية): <a href="${c.extra.url}" target="_blank" rel="noopener">${esc(c.extra.name)} — ${esc(c.extra.pf)}</a></p>`}</div></section>`}
  ${!(a.p && (a.p.yt || a.p.t)) ? '' : `<section class="card pad tr-step"><div class="tr-step-h"><span class="tr-sn">${nPod}</span><div><span class="tr-role">الخطوة ${ORD[nPod]} · ${hasC ? 'القناعة' : 'الاستماع'}</span><h3>${esc((a.p && a.p.t) || pKind)}</h3><span class="small muted">${esc((a.p && a.p.src) || '')}${a.p && a.p.dur ? ' · ' + esc(a.p.dur) : ''} · تُسمع هنا، والاحتساب داخل المنصة</span></div></div>
   ${trPodcast(a.p, 'ax' + a.n, true, a.n)}
   <div class="row" style="justify-content:flex-end;margin-top:10px;gap:10px">${st.pod === 'done' && st.a.pod
     ? `<button class="linkbtn" data-act="tr-pod-undo" data-n="${a.n}">تراجع</button><span class="tr-pill tr-ok">${ico('check')} اكتملت ${fmt(String(st.a.pod).slice(0, 10))}</span>`
     : `<button class="btn" id="trw_btn" data-act="tr-pod" data-n="${a.n}" ${trWatch(S.me, TRACK.id, a.n).pct >= trReq() ? '' : 'disabled aria-disabled="true"'}>${ico('check')} ${trWatch(S.me, TRACK.id, a.n).pct >= trReq() ? 'سجّل إتمام ' + esc(pKind === 'محاضرة' ? 'المحاضرة' : 'الحلقة') : 'تُفتح عند ' + trReq() + '%'}</button>`}</div></section>`}
  <section class="card pad tr-step"><div class="tr-step-h"><span class="tr-sn">${nCard}</span><div><span class="tr-role">الخطوة ${ORD[nCard]} · المهارة</span><h3>${esc(a.k.t)}</h3><span class="small muted">20 دقيقة في جلسة واحدة</span></div></div><p>${esc(a.k.intro)} إن لم يتوفر عمل قائم، فالبطاقة تمرينٌ على المثال.</p>
   <ol class="tr-howto">${a.k.steps.map(s => `<li>${esc(s)}</li>`).join('')}</ol>
   <details class="tr-ex"><summary>مثال تدريبي للتوضيح</summary><p>${esc(a.k.ex)}</p></details>
   ${st.lock ? `<div class="note" style="margin-top:12px">${ico('alert')} تُفتح البطاقة بعد ${hasC ? 'رفع شهادة الدورة' : 'إنهاء ' + esc(pKind === 'محاضرة' ? 'المحاضرة' : 'الحلقة')} أعلاه. واقرأها من الآن لتعرف ما سيُطلب منك.</div>` : ''}
   <div class="fgrid" style="margin-top:12px">${a.k.f.map((l, i) => `<div class="field"><label for="trk_${i}">${esc(l)}</label><textarea class="inp" id="trk_${i}" rows="2" maxlength="600" ${st.lock ? 'disabled' : ''}>${esc((card.f || [])[i] || '')}</textarea></div>`).join('')}</div>
   ${card.at ? `<p class="small muted" style="margin-top:6px">أرسلتها ${fmt(card.at.slice(0, 10))}. تقدر تعدّلها وتعيد إرسالها.</p>` : ''}
   ${(st.a.ack) ? `<div class="note ok" style="margin-top:8px">${ico('msg')} ${esc((U(st.a.ack.by) || {}).name || 'رئيسك')}: ${esc(st.a.ack.note || 'اطّلع على البطاقة')}</div>` : ''}
   <div class="row" style="justify-content:flex-end;margin-top:10px"><button class="btn" data-act="tr-card" data-n="${a.n}" ${st.lock ? 'disabled aria-disabled="true"' : ''}>${card.at ? 'تحديث البطاقة' : 'أرسل البطاقة'}</button></div></section>
  <div class="row tr-pn">${prev ? `<button class="btn ghost" data-act="tr-axis" data-n="${prev.n}">→ ${esc(prev.t)}</button>` : '<span></span>'}${next ? `<button class="btn ghost" data-act="tr-axis" data-n="${next.n}">${esc(next.t)} ←</button>` : ''}</div>`;
}
function vTrackBonus() {
  const b = TRACK.bonus; if (!b) { S.trackAxis = null; return vTrackMap() }
  const p = trProg(S.me) || { bonus: {} }, bo = p.bonus || {};
  return `<div class="tr-back"><button class="linkbtn" data-act="tr-axis" data-n="">${ico('menu')} خريطة المسار</button></div>
  <div class="tr-axhead"><span class="tr-n">${ico('spark')}</span><div><h1>${esc(b.t)}</h1><p>${esc(b.s)}</p></div></div>
  <section class="card pad tr-step">${trPodcast(b.p, 'ai')}
   <div class="row" style="justify-content:flex-end;margin-top:10px">${bo.pod ? `<span class="tr-pill tr-ok">${ico('check')} استمعت</span>` : `<button class="btn" data-act="tr-pod" data-n="ai">${ico('check')} أنهيت الحلقة</button>`}</div></section>
  <section class="card pad tr-step"><h3>تجربة صغيرة هذا الأسبوع</h3><p>${esc(b.tryIt)}</p>
   <h3 style="margin-top:10px">قواعد الاستخدام الآمن</h3><ul class="tr-rules">${b.rules.map(r => `<li>${esc(r)}</li>`).join('')}</ul>
   <h3 style="margin-top:12px">بطاقة التجربة <span class="small muted">(اختيارية)</span></h3>
   <div class="fgrid">${b.f.map((l, i) => `<div class="field"><label for="trb_${i}">${esc(l)}</label><textarea class="inp" id="trb_${i}" rows="2" maxlength="600">${esc((bo.f || [])[i] || '')}</textarea></div>`).join('')}</div>
   <div class="row" style="justify-content:flex-end;margin-top:10px"><button class="btn sec" data-act="tr-bonus">حفظ البطاقة</button></div></section>`;
}
/* شريط اختيار المسار: لا يظهر لمن له مسار واحد */
function trPicker() {
  const m = myTracks(S.me); if (m.length < 2) return '';
  return `<div class="tr-pick">${m.map(t => `<button class="btn ${t.id === TRACK.id ? '' : 'ghost'} sm" data-act="tr-pick" data-t="${esc(t.id)}">${esc(t.title)}</button>`).join('')}</div>`;
}
VIEWS.track = () => {
  const u = ME();
  if (S.role === 'linemgr' && S.trTab === 'team') return trTabs() + vTrackTeam();
  const mine = myTracks(S.me);
  // مسارٌ اختاره مدير التدريب في «المسارات التدريبية» لا يصير مساره هو في «مساري»
  if (S.track && !mine.some(t => t.id === S.track)) S.track = null;
  if (!mine.length) return `${pg('المسارات التدريبية', '')}<div class="card empty">${ico('flag')}<div>لم يُسنَد إليك مسار تدريبي بعد. إذا تشوف إنه يخصك، تواصل مع إدارة التدريب.</div></div>`;
  let body = S.trackAxis ? vTrackAxis(S.trackAxis) : vTrackMap();
  // يرى «مسار التمثّل» وحده: يُقال له إن مساره الوظيفي لم يُسند، لا أن يظنّ أن هذا كل شيء
  if (!S.trackAxis && S.role === 'employee' && u && (u.roles || []).includes('employee') && !myJobTracks(S.me).length) {
    const asked = trAskedToday();
    body = body.replace('<div class="card tr-hero', `<div class="note tr-nojob" style="margin-bottom:16px">مسارك الوظيفي ما أُسند لك بعد، وتُسنده إدارة التدريب على مسمّاك. <button class="linkbtn" data-act="tr-ask"${asked ? ' disabled' : ''}>${asked ? 'أُرسل الطلب اليوم' : 'أبلغ إدارة التدريب'}</button></div><div class="card tr-hero`);
  }
  return (S.role === 'linemgr' ? trTabs() : '') + trPicker() + body;
};
function trTabs() {
  const n = trTeamCards().filter(x => !x.ack).length;
  return `<div class="emp-sub" role="tablist"><button role="tab" class="${S.trTab !== 'team' ? 'on' : ''}" data-act="tr-tab" data-t="mine">مساري</button><button role="tab" class="${S.trTab === 'team' ? 'on' : ''}" data-act="tr-tab" data-t="team">بطاقات فريقي${n ? ` <span class="badge num">${n}</span>` : ''}</button></div>`;
}

/* ---------- الرئيس: بطاقات فريقه ---------- */
/* كانت بطاقات الفريق تُقرأ من مسار الرئيس نفسه، والمسارات مقسومةٌ بالمستوى
   (مدير إدارة، رؤساء أقسام، موظفون)، فلا يرى الرئيس في الغالب بطاقة موظفه
   مع أن الإشعار وصله. كلُّ موظفٍ يُقرأ الآن من مساره هو، وكلُّ ما يُحسب من
   «المسار المعروض» يُحسب في مساره بتبديله مؤقتًا ثم إرجاعه. */
function trWith(tid, fn) { const keep = S.track; S.track = tid; try { return fn() } finally { S.track = keep } }
const trTeam = () => DB.users.filter(u => inc(u) && u.managerId === S.me && myTracks(u.id).length);
function trTeamCards() {
  const out = [];
  trTeam().forEach(u => myTracks(u.id).forEach(t => trWith(t.id, () => {
    const p = trProg(u.id); if (!p) return;
    Object.entries(p.axes || {}).forEach(([n, a]) => { if (a.card && a.card.at) out.push({ u, n: +n, a, card: a.card, ack: (p.acks || {})[n], p, track: t.id }) });
  })));
  return out.sort((x, y) => (x.ack ? 1 : 0) - (y.ack ? 1 : 0) || y.card.at.localeCompare(x.card.at));
}
function vTrackTeam() {
  const team = trTeam();
  const cards = trTeamCards();
  /* صفٌّ لكل موظفٍ في كل مسارٍ له، والمقام عدد محاور مساره هو: المسارات
     من سبعةٍ إلى ثمانيةَ عشر محورًا. والساعات لا تُعرض إن لم يكن في
     مسارات الفريق شهادات. واسم المسار يظهر إن اختلفت مسارات الفريق. */
  const rows = []; team.forEach(u => myTracks(u.id).forEach(t => rows.push({ u, t })));
  const anyC = rows.some(r => (r.t.axes || []).some(a => !!a.c)), many = new Set(rows.map(r => r.t.id)).size > 1;
  return `${pg('بطاقات التطبيق لفريقك', 'بطاقات التطبيق اللي أرسلها المرتبطون بك في مساراتهم. اطّلع عليها واكتب ملاحظة إذا حبيت.')}
  ${rows.length ? `<div class="card tbl-wrap" style="margin-bottom:16px"><table><thead><tr><th>المتدرّب</th><th>محاور مكتملة</th><th>بطاقات مرسلة</th>${anyC ? '<th>ساعات معتمدة</th>' : ''}</tr></thead><tbody>${rows.map(({ u, t }) => { const s = trWith(t.id, () => trSummary(u.id)), N = (t.axes || []).length || 1; return `<tr><td><b>${esc(u.name)}</b>${many ? `<div class="small muted">${esc(t.title)}</div>` : ''}</td><td class="num"><bdi>${s.done} / ${N}</bdi></td><td class="num">${s.cards}</td>${anyC ? `<td class="num">${num(s.hours)}</td>` : ''}</tr>` }).join('')}</tbody></table></div>` : ''}
  ${cards.length ? cards.map(x => trWith(x.track, () => trCardView(x, true))).join('') : `<div class="card empty">${ico('inbox')}<div>${team.length ? 'ما وصلت بطاقات للحين.' : 'ما عندك موظفون مرتبطون بك في المسارات.'}</div></div>`}`;
}
function trCardView(x, canAck) {
  const a = TR_AX(x.n);
  return `<article class="card pad tr-cardv"><div class="row" style="justify-content:space-between;gap:8px;flex-wrap:wrap"><div><b>${esc(x.u.name)}</b> · <span class="small muted">المحور ${x.n}: ${esc(a.t)} · ${fmt(x.card.at.slice(0, 10))}</span></div>
   ${x.ack ? `<span class="tr-pill tr-ok">${ico('check')} اطّلعت</span>` : ''}</div>
   <b class="tr-cname">${esc(a.k.t)}</b>
   <dl class="tr-dl">${a.k.f.map((l, i) => `<dt>${esc(l)}</dt><dd>${esc((x.card.f || [])[i] || '—')}</dd>`).join('')}</dl>
   ${x.ack ? (x.ack.note ? `<div class="small muted">ملاحظتك: ${esc(x.ack.note)}</div>` : '')
    : canAck ? `<div class="row" style="gap:8px;margin-top:8px"><input class="inp" id="tra_${x.u.id}_${esc(TRACK.id)}_${x.n}" placeholder="ملاحظة قصيرة له (اختياري)" maxlength="300" style="flex:1"><button class="btn sec" data-act="tr-ack" data-u="${x.u.id}" data-t="${esc(TRACK.id)}" data-n="${x.n}">اطّلعت</button></div>` : ''}</article>`;
}

/* ---------- مدير التدريب: متابعة المسار ---------- */
/* الإدارة تنتقل بين المسارات، وتستورد تعريف مسار كاملًا دفعة واحدة:
   تأليف 35 محورًا يدويًا في نموذج غير عملي، والاستيراد يجعلها دقيقتين */
function trAdmBar() {
  const all = trAll();
  /* لا زرّ تحميل ولا استيراد في الواجهة: مسارات الأدلة مضمّنة فتوجد.
     وأدوات الملفات مطويّة لمن يكتب مسارًا من عنده */
  return `<div class="card pad" style="margin-bottom:16px">
   <div class="row wrap" style="gap:8px;align-items:center">
    <b style="color:var(--navy)">المسار:</b>
    ${all.map(t => `<button class="btn ${t.id === TRACK.id ? '' : 'ghost'} sm" data-act="tr-pick" data-t="${esc(t.id)}">${esc(t.title)} <span class="small muted">${t.axes.length}</span></button>`).join('')}
   </div>
   <details class="tr-adv" style="margin-top:12px">
    <summary class="small muted" style="cursor:pointer">أدوات متقدّمة</summary>
    <div class="row wrap" style="gap:8px;margin:10px 0 4px">
     <button class="btn sec sm" data-act="tr-imp">استيراد مسار من عندك</button>
     <button class="btn sec sm" data-act="tr-exp">تصدير تعريف المسار</button>
    </div>
    <div class="small muted">لمسارٍ تكتبه بنفسك أو تحتفظ بنسخة منه. ومسارات الأدلة موجودة أصلًا ولا تحتاجها.</div>
   </details></div>`;
}
function trImpModal() {
  mask(`${mHead('استيراد مسار تدريبي', 'ألصق تعريف المسار (JSON). يُنشئ مسارًا جديدًا أو يحدّث القائم بالمعرّف نفسه.')}<div class="m-b">
   <div class="note" style="margin-bottom:10px">الحقول المطلوبة: <code>id</code> و<code>title</code> و<code>axes</code>. ولا يمسّ الاستيراد تقدّم المشاركين ولا قائمة المضافين.</div>
   <div class="field"><label for="tr_json">تعريف المسار</label><textarea class="inp" id="tr_json" rows="12" dir="ltr" style="font-family:ui-monospace,monospace;font-size:12px" placeholder='{"id":"edu_staff","title":"موظفو الشؤون التعليمية","axes":[…]}'></textarea></div>
   </div><div class="m-f"><button class="btn sec" data-act="close">إلغاء</button><button class="btn" data-act="tr-imp-go">استورد</button></div>`, 'wide');
}
function vTrackAdm() {
  const L = trLeaders(), sums = L.map(u => ({ u, s: trSummary(u.id) }));
  const started = sums.filter(x => x.s.started).length, finished = sums.filter(x => x.s.done === TRACK.axes.length).length;
  const cards = sums.reduce((t, x) => t + x.s.cards, 0), pend = sums.reduce((t, x) => t + x.s.pending, 0);
  const conf = trConf();
  /* كل نقطةٍ في خليتها: كانت النقاط تُكتب في الصف بلا <td>، فيُخرجها المتصفح من الجدول
     صفوفًا رمادية فوق رأسه، وتنزاح الأرقام تحت المحاور الأولى. */
  const dot = s => `<span class="tr-dot ${s.done ? 'd' : s.started ? 'p' : ''}" title="${s.done ? 'مكتمل' : s.started ? 'بدأ' : 'لم يبدأ'}"></span>`;
  const others = DB.users.filter(u => inc(u) && u.active !== false && !isLeader(u) && !(u.roles || []).every(r => r === 'sysadmin' || r === 'trainer'));
  return `${pg('المسارات التدريبية', 'متابعة المشاركين: من بدأ، ووين وصل، وبطاقات التطبيق اللي أرسلوها.')}
  ${trAdmBar()}
  <div class="grid g4" style="margin-bottom:16px">${kpiTile('users', 'var(--sky-2)', 'var(--teal)', L.length, 'في المسار')}${kpiTile('play', 'var(--sky-2)', 'var(--teal)', started, 'بدؤوا')}${kpiTile('award', 'var(--sky-2)', 'var(--teal)', finished, 'أكملوا المسار')}${kpiTile('clock', 'var(--sky-2)', 'var(--teal)', pend, 'شهادات بانتظار اعتمادك')}</div>
  ${pend ? `<div class="note" style="margin-bottom:12px">${ico('clock')} شهادات الدورات تصلك في «الطلبات والمتابعة ← الدورات الخارجية»، ومكتوب فيها رقم المحور. <button class="linkbtn" data-act="go" data-v="requests">افتح الطلبات</button></div>` : ''}
  <div class="card tbl-wrap"><table class="tr-mx"><thead><tr><th>المشارك</th>${TRACK.axes.map(a => `<th title="${esc(a.t)}" class="num">${a.n}</th>`).join('')}<th>البطاقات</th><th>الساعات</th><th></th></tr></thead>
  <tbody>${sums.map(({ u, s }) => `<tr><td><b>${esc(u.name)}</b><div class="small muted">${esc(u.title || '')}</div></td>${s.st.map(x => `<td class="tr-c">${dot(x)}</td>`).join('')}<td class="num">${s.cards}</td><td class="num">${num(s.hours)}</td><td>${s.cards ? `<button class="btn ghost sm" data-act="tr-who" data-u="${u.id}">البطاقات</button>` : ''}</td></tr>`).join('') || `<tr><td colspan="${TRACK.axes.length + 4}" class="muted">لا أحد في هذا المسار بعد. أضف المشاركين من «المشاركون» تحت.</td></tr>`}</tbody></table></div>
  <div class="small muted" style="margin:6px 2px 16px"><span class="tr-dot d"></span> مكتمل (دورة معتمدة + حلقة + بطاقة) · <span class="tr-dot p"></span> بدأ · <span class="tr-dot"></span> لم يبدأ</div>
  <div class="card pad"><h3>المشاركون في «${esc(TRACK.title)}»</h3><div class="h-sub">${(TRACK.roles || []).length ? `كل من له صفة «${(TRACK.roles || []).map(r => ROLES[r] || r).join('» أو «')}» داخل المسار تلقائيًا. وأضف هنا من يخصّه المسار بدون هذه الصفة.` : 'المسار بالإضافة اليدوية: أضف هنا من يخصّه.'}</div>
   <div class="note" style="margin:10px 0">${ico('alert')} تُضاف إلى المسار المختار أعلاه: <b>${esc(TRACK.title)}</b>. تأكّد أنه مساره قبل الإضافة.</div>
   <div class="row wrap" style="gap:8px;margin:10px 0"><select class="inp" id="tr_add" style="max-width:420px">${options(others.map(u => { const m = myJobTracks(u.id); return [u.id, `${u.name} — ${m.length ? 'في: ' + m.map(t => t.title).join('، ') : 'بلا مسار وظيفي'}`] }), '', 'اختر موظفًا…')}</select><button class="btn sec" data-act="tr-add">أضف للمسار</button></div>
   ${(conf.extra || []).length ? `<div class="row wrap" style="gap:6px">${conf.extra.map(id => `<span class="tag">${esc((U(id) || {}).name || id)} <button class="linkbtn" data-act="tr-rm" data-u="${id}" aria-label="إزالة">✕</button></span>`).join('')}</div>` : ''}</div>
  ${trNoTrackCard(others)}`;
}
VIEWS.trackadm = vTrackAdm;

/* ---------- التحقق من تعريف المسار وإنشاؤه ---------- */
function trUpsert(o) {
  const no = m => ({ ok: false, msg: m });
  if (!o || typeof o !== 'object' || Array.isArray(o)) return no('المتوقع كائن واحد');
  if (!/^[A-Za-z0-9_-]{2,40}$/.test(o.id || '')) return no('معرّف غير صالح — حروف لاتينية وأرقام و_ و- فقط');
  if ((o.title || '').trim().length < 3) return no('العنوان مطلوب');
  if (!Array.isArray(o.axes) || !o.axes.length) return no('المسار بلا محاور');
  if (o.axes.length > 60) return no('عدد المحاور يتجاوز 60');
  const bad = o.axes.findIndex(a => !a || typeof a !== 'object' || !a.n || !(a.t || '').trim());
  if (bad >= 0) return no(`المحور رقم ${bad + 1} ناقص — كل محور يحتاج n وt`);
  if (new Set(o.axes.map(a => +a.n)).size !== o.axes.length) return no('أرقام المحاور مكرّرة');
  const keep = DB.tracks.find(x => x.id === o.id);
  const rec = Object.assign(keep || { id: o.id, extra: [], off: [] }, {
    title: String(o.title).trim(), cat: o.cat || 'lead', audience: o.audience || '', intro: o.intro || '',
    roles: Array.isArray(o.roles) ? o.roles.filter(r => ROLES[r]) : [], start: o.start || { q: '', f: [] },
    axes: o.axes, active: true
  });
  if (o.bonus) rec.bonus = o.bonus; else delete rec.bonus;
  if (!keep) DB.tracks.push(rec);
  audit(keep ? 'track.update' : 'track.create', 'track', rec.id, `${rec.title} — ${rec.axes.length} محورًا`);
  return { ok: true, rec, isNew: !keep };
}

/* ---------- الإجراءات ---------- */
Object.assign(ACT, {
  'tr-tab'(t) { S.trTab = t.dataset.t; draw() },
  'tr-pick'(t) { S.track = t.dataset.t; S.trackAxis = null; draw(); scrollTo(0, 0) },
  'tr-axis'(t) { S.trackAxis = t.dataset.n || null; S._trPlay = null; if (S.view !== 'track') go('track'); else draw(); scrollTo(0, 0) },
  'tr-play'(t) { S._trPlay = t.dataset.k; draw() },
  'tr-start'() { const p = trMine(); TRACK.start.f.forEach((_, i) => p.start[i] = fieldVal('trs_' + i)); if (!Object.values(p.start).some(v => v)) { toast('اكتب سطر واحد على الأقل'); return } trSave(p, 'start'); toast('حُفظت وقفتك. بالتوفيق في المسار'); draw() },
  'tr-ref'(t) { const p = trMine(), n = t.dataset.n; p.axes[n] = p.axes[n] || {}; p.axes[n].reflect = fieldVal('tr_ref'); trSave(p); toast('حُفظت') },
  'tr-pod'(t) {
    const p = trMine(), n = t.dataset.n;
    if (n === 'ai') { p.bonus.pod = nowISO() }
    else {
      const w = trWatch(S.me, TRACK.id, n);
      if (w.pct < trReq()) return toast('ما اكتملت بعد', `سمعتَ ${pctT(Math.floor(w.pct))} وتُحتسب عند ${pctT(trReq())}`);
      p.axes[n] = p.axes[n] || {}; p.axes[n].pod = nowISO();
    }
    trSave(p, 'podcast'); toast('اكتملت المحاضرة'); draw();
  },
  /* ما سُجّل بالخطأ يُمحى: كان زرُّ الإقرار القديم يُحتسب بنقرةٍ واحدة،
     ومن ضغطه قبل أن يسمع ما كان له من المنصة مخرج. */
  'tr-pod-undo'(t) {
    confirmBox('تراجع عن إتمام المحاضرة؟',
      'تُعاد إلى «لم تبدأ»، وتُقفل بطاقة التطبيق حتى يبلغ عدّاد السماع حدَّه. وما كتبته في البطاقة يبقى محفوظًا.',
      'tr-pod-undo-ok', t.dataset.n);
  },
  'tr-pod-undo-ok'(t) {
    const n = t.dataset.id, p = trMine();
    p.axes[n] = p.axes[n] || {};
    delete p.axes[n].pod; delete p.axes[n].attested;
    trSave(p, 'podcast'); closeLayer(); toast('رُجع عن الإتمام'); draw();
  },
  'tr-bonus'() { const p = trMine(); p.bonus.f = TRACK.bonus.f.map((_, i) => fieldVal('trb_' + i)); p.bonus.at = nowISO(); trSave(p, 'bonus'); toast('حُفظت بطاقة التجربة') },
  'tr-card'(t) {
    const a = TR_AX(t.dataset.n), f = a.k.f.map((_, i) => fieldVal('trk_' + i));
    if (f.filter(Boolean).length < 2) { toast('عبّ البطاقة', 'اكتب إجابة موجزة في خانتين على الأقل'); return }
    const p = trMine(), x = p.axes[a.n] = p.axes[a.n] || {}, first = !(x.card && x.card.at);
    x.card = { f, at: nowISO() }; if (!first && p.acks) delete p.acks[a.n];
    trSave(p, 'card');
    trNotifyUp(`${(ME() || {}).name} أرسل بطاقة تطبيق: ${a.k.t}`, `<p>المحور ${a.n}: <b>${esc(a.t)}</b>.</p>${a.k.f.map((l, i) => `<p><b>${esc(l)}:</b> ${esc(f[i] || '—')}</p>`).join('')}`);
    toast(first ? 'أُرسلت البطاقة لرئيسك وإدارة التدريب' : 'حُدّثت البطاقة'); draw();
  },
  'tr-cert'(t) {
    const a = TR_AX(t.dataset.n), c = a.c;
    S._trc = a.n;
    mask(`${mHead('شهادة إتمام الدورة', `المحور ${a.n}: ${esc(a.t)}`)}<div class="m-b">
     <div class="note" style="margin-bottom:12px"><b>${esc(c.name)}</b> — ${esc(c.pf)}. تروح الشهادة لإدارة التدريب، وتنحسب ساعاتها في سجلك بعد الاعتماد.</div>
     <div class="fgrid"><div class="field"><label for="trc_date">تاريخ الإتمام *</label><input class="inp" id="trc_date" type="date" max="${TODAY()}" value="${TODAY()}"></div>
      <div class="field"><label for="trc_h">عدد الساعات${c.h ? '' : ' * (كما في الشهادة)'}</label><input class="inp" id="trc_h" type="number" min="0.5" max="60" step="0.5" ${c.h ? `value="${c.h}" readonly style="background:var(--sky-3)"` : ''}></div>
      <div class="field full"><label for="trc_f">ملف الشهادة * (${FMAX_TXT})</label><input class="inp" id="trc_f" type="file" accept=".pdf,.jpg,.jpeg,.png"></div></div>
     ${c.h ? `<p class="small muted" style="margin-top:8px">مدة الدورة ${esc(c.dur)}، وتنحسب ${num(c.h)} ساعة (مقرّبة لأقرب نصف ساعة للأسفل).</p>` : ''}</div>
    <div class="m-f"><button class="btn sec" data-act="close">إلغاء</button><button class="btn" data-act="tr-cert-go">أرسل للاعتماد</button></div>`);
  },
  'tr-cert-go': safe(async () => {
    const a = TR_AX(S._trc), c = a.c, cf = document.getElementById('trc_f').files[0];
    const hours = c.h || +fieldVal('trc_h');
    if (!fieldVal('trc_date')) { toast('اختر تاريخ الإتمام'); return }
    if (!hours || hours <= 0) { toast('اكتب عدد الساعات كما في الشهادة'); return }
    if (!cf) { toast('ارفع ملف الشهادة'); return }
    const sf = await storeFile(cf); if (!sf.ok) { toast('ملف الشهادة غير مقبول', sf.msg); return }
    const r = submitExt(S.me, { title: c.name, provider: c.pf, trainer: '', date: fieldVal('trc_date'), hours, field: TRACK.cat, desc: `${TRACK.title} — المحور ${a.n}: ${a.t}`, skills: '', certFile: sf.id, attach: [] });
    if (!r.ok) { DB.files = DB.files.filter(x => x.id !== sf.id); commit('files'); toast('تعذّر الإرسال', r.msg); return }
    r.req.track = TRACK.id; r.req.axis = a.n; commit('extreq');
    closeLayer(); toast('أُرسلت الشهادة لإدارة التدريب'); draw();
  }),
  'tr-final'() {
    const sm = trSummary(S.me); if (sm.done < TRACK.axes.length) { toast('أكمل ' + axN(TRACK.axes.length) + ' أول'); return }
    const p = trMine(); p.final = { at: nowISO(), hours: sm.hours }; trSave(p, 'final');
    trNotifyUp(`${(ME() || {}).name} أكمل ${TRACK.title}`, `<p>أكمل ${axN(TRACK.axes.length)}: ${TRACK.axes.map(a => esc(a.t)).join('، ')}.</p><p>${sm.anyCourse ? `الساعات المعتمدة: <b>${num(sm.hours)}</b>. ` : ''}وبطاقات التطبيق في صفحة المسار.</p>`);
    toast('أُرسلت بطاقة الإنجاز. جزاك الله خيرًا'); draw();
  },
  // البطاقة في مسار الموظف لا في المسار المعروض للرئيس: يُكتب الاطلاع ويُرسل إشعاره من مساره
  'tr-ack'(t) { trWith(t.dataset.t || trCurId(), () => {
    const p = trProg(t.dataset.u), n = t.dataset.n; if (!p || !p.axes[n]) return;
    const note = fieldVal(`tra_${t.dataset.u}_${TRACK.id}_${n}`);
    p.acks = p.acks || {}; p.acks[n] = { by: S.me, at: nowISO(), note };
    trSave(p, 'ack');
    notify(t.dataset.u, `اطّلع ${(ME() || {}).name} على بطاقتك: ${TR_AX(n).k.t}`, TRACK.title, note ? `<p>${esc(note)}</p>` : '<p>اطّلع رئيسك على بطاقة التطبيق.</p>', 'افتح المسار', 'employee:track');
    toast('تم');
  }); draw() },
  'tr-who'(t) {
    const u = U(t.dataset.u), p = trProg(u.id); if (!p) return;
    const list = Object.entries(p.axes || {}).filter(([, a]) => a.card && a.card.at).map(([n, a]) => ({ u, n: +n, a, card: a.card, ack: (p.acks || {})[n] }));
    mask(`${mHead('بطاقات التطبيق', esc(u.name))}<div class="m-b">${Object.values(p.start || {}).some(Boolean) ? `<div class="card pad" style="margin-bottom:10px"><b>وقفة البداية</b><dl class="tr-dl">${TRACK.start.f.map((l, i) => `<dt>${l}</dt><dd>${esc((p.start || {})[i] || '—')}</dd>`).join('')}</dl></div>` : ''}${list.map(x => trCardView(x, false)).join('')}</div><div class="m-f"><button class="btn sec" data-act="close">إغلاق</button></div>`, 'wide');
  },
  /* الشاشة تفتح على «مسار القيادات» سلفًا، فكان يُضاف الموظف إلى مسارٍ
     ليس مساره ثم يرى محاور قيادةٍ لا تخصّه ويظنّ مساره «اختفى». تأكيدٌ
     يسمّي الاثنين، وتنبيهٌ إن كان له مسارٌ غيره. والتدقيق كان يسجّل
     المضاف ولا يسجّل إلى أين، فلا يُعرف بعدها ما جرى. */
  'tr-add'() {
    const id = fieldVal('tr_add'); if (!id) return;
    const u = U(id) || {}, has = myJobTracks(id);
    if (myTracks(id).some(t => t.id === TRACK.id)) return toast('موجودٌ أصلًا', `${u.name} في «${TRACK.title}»`);
    S._trAdd = id;
    confirmBox('إضافة إلى مسار',
      `إضافة <b>${esc(u.name)}</b> إلى <b>«${esc(TRACK.title)}»</b>.` +
      (has.length ? `<br><span style="color:var(--gold-d,#8A5C12)">تنبيه: هو الآن في «${esc(has.map(t => t.title).join('، '))}». الإضافة لا تنقله، بل تجعله في مسارين.</span>` : ''),
      'tr-add-ok');
  },
  'tr-add-ok'() {
    const id = S._trAdd; S._trAdd = null; if (!id) return; closeLayer();
    let c = DB.tracks.find(t => t.id === TRACK.id); if (!c) { c = { id: TRACK.id, extra: [], off: [] }; DB.tracks.push(c) }
    c.extra = [...new Set([...(c.extra || []), id])]; c.off = (c.off || []).filter(x => x !== id);
    commit('tracks'); audit('track.add', 'tracks', TRACK.id, `${(U(id) || {}).name || id} ← ${TRACK.title}`);
    toast('أُضيف للمسار', `${(U(id) || {}).name || ''} — ${TRACK.title}`); draw();
  },
  'tr-exp'() {
    const t = TRACK, out = { id: t.id, title: t.title, cat: t.cat, audience: t.audience, intro: t.intro, roles: t.roles || [], start: t.start, axes: t.axes };
    if (t.bonus) out.bonus = t.bonus;
    saveFile(`track-${t.id}.json`, new Blob([JSON.stringify(out, null, 1)], { type: 'application/json' }));
  },
  'tr-imp'() { if (!needRole('trainmgr')) return; trImpModal() },
  'tr-imp-go'() {
    if (!needRole('trainmgr')) return;
    const raw = (fieldVal('tr_json') || '').trim();
    if (!raw) { toast('المربّع فارغ', 'الصق تعريف المسار أولًا'); return }
    let o; try { o = JSON.parse(raw) } catch (e) { toast('التعريف غير صالح', 'تأكّد أنك نسخت محتوى الملف كاملًا'); return }
    const r = trUpsert(o);
    if (!r.ok) { toast(r.msg); return }
    commit('tracks'); S.track = r.rec.id; closeLayer();
    toast(r.isNew ? `أُنشئ «${r.rec.title}»` : `حُدّث «${r.rec.title}»`, `${r.rec.axes.length} محورًا`); draw();
  },
  'tr-rm'(t) { const c = DB.tracks.find(x => x.id === TRACK.id); if (!c) return; c.extra = (c.extra || []).filter(x => x !== t.dataset.u); commit('tracks'); audit('track.rm', 'tracks', TRACK.id, `${(U(t.dataset.u) || {}).name || t.dataset.u} ← ${TRACK.title}`); draw() },
});
/* ---------- الربط مع القوائم والرئيسية ---------- */
NAV.linemgr.splice(1, 0, ['track', 'بطاقات فريقي', 'flag']);
NAV.trainmgr.splice(Math.max(1, NAV.trainmgr.findIndex(x => x[0] === 'library' || x[0] === 'libadmin') + 1), 0, ['trackadm', 'المسارات التدريبية', 'flag']);
/* المسار أولًا: هو أثقل ما في «تعلّم»، وكان يُدفع آخرها */
EMP_GROUPS.learn.subs.unshift(['track', 'مساري التدريبي']); EMP_GROUP_OF.track = 'learn';
{ const orig = VIEWS.track; VIEWS.track = () => (S.role === 'employee' ? (S.empLast.learn = 'track', empGroupBar('learn', 'track')) : '') + orig() }
const _empGroupBar = empGroupBar;
// التسمية كانت «مسار القيادات» لكل أحد، فيقرأ موظف الشؤون التعليمية
// اسم مسارٍ ليس مساره. تُؤخذ الآن من مسار المستخدم نفسه.
empGroupBar = function (g, cur) {
  const o = EMP_GROUPS[g], keep = o.subs;
  if (g === 'learn') {
    const mine = myTracks(S.me) || [];
    o.subs = mine.length
      ? keep.map(x => x[0] === 'track' ? ['track', mine.length > 1 ? 'مساراتي التدريبية' : (mine[0].title || 'مساري التدريبي')] : x)
      : keep.filter(x => x[0] !== 'track');
  }
  const h = _empGroupBar(g, cur); o.subs = keep; return h;
};
TASK_ICON.track = ['flag', '#072C49', '#9DDAE5'];
const _empTasks = empTasks;
empTasks = function (u) {
  const T = _empTasks(u);
  /* مهمة المسار الوظيفي في «المطلوب منك». كانت تُبنى على المسار المعروض، وهو «مسار التمثّل»
     المثبّت أولًا ما لم يختر الموظف غيره، فلا تظهر لأحد. فتُبنى على مساره الوظيفي نفسه. */
  const jt = u && myJobTracks(u.id)[0];
  if (jt) trWith(jt.id, () => {
    const s = trSummary(u.id), N = (TRACK.axes || []).length || 1;
    if (!s.final && s.next) T.splice(Math.min(1, T.length), 0, { kind: 'track', title: `${TRACK.title}: ${s.next.t}`,
      sub: `المحور ${s.next.n} من ${N} · أكملتَ ${s.done} منها`, pct: Math.round(s.done * 100 / N),
      btn: s.started ? 'واصل' : 'ابدأ الآن', primary: true, act: 'tr-open', id: TRACK.id });
  });
  return T;
};

/* ملخّصُ مسارٍ بعينه: trSummary تقرأ المسار المعروض، والصدر يعرض
   المثبّت وإن كان الموظف ينظر في مسارٍ آخر. */
function trOf(uid, t) {
  const p = (DB.trackprog || []).find(x => x.userId === uid && x.track === t.id) || {};
  const ax = t.axes || [], A = p.axes || {};
  const ok = a => {
    const st = A[a.n] || {}, hasPod = !!(a.p && (a.p.yt || a.p.t));
    const courseOk = !a.c || (DB.extreq || []).some(x => x.userId === uid && x.track === t.id && +x.axis === +a.n && x.status === 'approved');
    return courseOk && (!hasPod || !!st.pod) && !!(st.card && st.card.at);
  };
  const done = ax.filter(ok).length;
  return { done, total: ax.length, next: ax.find(a => !ok(a)), started: done > 0 || Object.keys(A).length > 0 || !!p.at, final: p.final };
}

/* ---------- صدر الصفحة الرئيسية: المسار المثبّت ---------- */
const _homePin = VIEWS.home;
VIEWS.home = function () {
  const u = ME(), html = _homePin.apply(this, arguments);
  if (!u || !(u.roles || []).includes('employee') || S.role !== 'employee') return html;
  const t = myTracks(u.id).find(x => x.pin); if (!t) return html;
  const s = trOf(u.id, t), pct = s.total ? Math.round(s.done * 100 / s.total) : 0;
  const band = `<section class="card tr-feat" aria-label="${esc(t.title)}">
   <span class="pattern tr-feat-pat" aria-hidden="true"></span>
   <div class="tr-feat-b">
    <span class="tr-feat-k">${ico('flag')} مسار الجمعية</span>
    <h2>${esc(t.title)}</h2>
    <p>${s.next ? 'التالي: ' + esc(s.next.t) : 'أتممتَ المسار كاملًا — جزاك الله خيرًا على ما بذلت.'}</p>
    <div class="tr-feat-bar"><i style="width:${pct}%"></i></div>
    <span class="tr-feat-m"><bdi class="num">${s.done}</bdi> من <bdi class="num">${s.total}</bdi> ${axN(s.total).replace(/^\S+\s/, '') || 'محاور'}</span>
   </div>
   <button class="btn tr-feat-cta" data-act="tr-open" data-t="${esc(t.id)}">${s.started ? (s.next ? 'واصل المسار' : 'افتح المسار') : 'ابدأ المسار'}</button>
  </section>`;
  return html.indexOf('<div class="emp-cols">') < 0 ? html : html.replace('<div class="emp-cols">', band + '<div class="emp-cols">');
};
ACT['tr-open'] = t => { S.track = t.dataset.t || t.dataset.id; S.trackAxis = null; go('track') };

/* ---------- التنسيق ---------- */
(() => { const st = document.createElement('style'); st.textContent = `
.trw{margin:8px 0 6px}
.trw-bar{height:5px;border-radius:99px;background:#E3DCD1;overflow:hidden;max-width:360px}
.trw-bar i{display:block;height:100%;border-radius:99px;background:var(--teal,#007497);transition:width .4s}
.tr-feat{display:flex;flex-wrap:wrap;gap:18px;align-items:center;justify-content:space-between;position:relative;overflow:hidden;padding:20px 22px;margin-bottom:16px;border:0;background:linear-gradient(135deg,#0C3A5E,var(--navy))}
.tr-feat-pat{position:absolute;inset:0;opacity:.14;pointer-events:none}
.tr-feat-b{position:relative;z-index:1;flex:1;min-width:240px}
.tr-feat-k{display:inline-flex;align-items:center;gap:6px;font-size:12.5px;font-weight:700;color:var(--gold,#DEA470)}
.tr-feat h2{font-family:var(--display);font-size:21px;color:#fff;margin:4px 0 4px}
.tr-feat p{color:#D5E5EE;font-size:14px;line-height:1.75;margin-bottom:10px}
.tr-feat-bar{height:6px;border-radius:99px;background:rgba(157,218,229,.22);overflow:hidden;max-width:420px}
.tr-feat-bar i{display:block;height:100%;border-radius:99px;background:var(--gold,#DEA470)}
.tr-feat-m{display:block;margin-top:7px;font-size:12.5px;color:#BFD6DD}
.tr-feat-cta{position:relative;z-index:1;flex:none}
.tr-hero-pin{box-shadow:inset 0 0 0 2px rgba(222,164,112,.5)}
@media(max-width:560px){.tr-feat{padding:18px}.tr-feat-cta{width:100%}}
.tr-hero{display:flex;flex-wrap:wrap;gap:20px;align-items:center;justify-content:space-between;padding:22px;background:var(--navy);color:#fff;border:0;margin-bottom:16px}
.tr-hero h2{font-family:var(--display);font-size:22px;color:#fff;margin-bottom:6px}.tr-hero p{color:#D5E5EE;font-size:14.5px;line-height:1.8;max-width:640px}
.tr-legend{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px}.tr-legend span{background:rgba(157,218,229,.14);color:#D5E5EE;border-radius:99px;padding:4px 12px;font-size:13px}.tr-legend b{color:#fff}
.tr-hero-t{flex:999 1 420px}.tr-hero-s{flex:1 1 200px;display:flex;gap:14px;align-items:center}.tr-hero-s>div:last-child{display:flex;flex-direction:column;gap:2px;font-size:13.5px;color:#C4D8E5}.tr-hero-s b{color:#fff;font-size:16px}
.tr-ring{width:84px;height:84px;border-radius:50%;display:grid;place-items:center;flex:none}.tr-ring>div{width:66px;height:66px;border-radius:50%;background:var(--navy);display:flex;flex-direction:column;align-items:center;justify-content:center;line-height:1.1}.tr-ring b{font-size:22px;font-family:var(--display);color:#fff}.tr-ring span{font-size:11px;color:#C4D8E5}
.tr-start{margin-bottom:16px;border-color:var(--teal)}.tr-start h3{display:flex;gap:6px;align-items:center}.tr-start p{color:var(--ink-2);margin:4px 0 10px}
.tr-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,300px),1fr));gap:12px}
.tr-ax{display:grid;grid-template-columns:auto 1fr;gap:6px 12px;align-items:center;text-align:start;padding:16px;cursor:pointer;transition:border-color .15s}
.tr-ax:hover{border-color:var(--teal)}.tr-ax.is-next{border:2px solid var(--teal)}.tr-ax.is-done{background:var(--sky-3,#F2F9FB)}
.tr-n{width:44px;height:44px;border-radius:12px;background:var(--navy);color:var(--sky);display:grid;place-items:center;font-weight:700;font-size:16px;flex:none}
.tr-ax-t{display:flex;flex-direction:column;min-width:0}.tr-ax-t b{color:var(--navy);font-size:15.5px}.tr-ax-t span{font-size:13px;color:var(--ink-2)}
.tr-ax-st{grid-column:1/-1;display:flex;flex-wrap:wrap;gap:6px;margin-top:4px}
.tr-pill{display:inline-flex;align-items:center;gap:4px;border-radius:99px;padding:3px 10px;font-size:12px;font-weight:600;white-space:nowrap}.tr-pill .i{width:13px;height:13px}
.tr-ok{background:#E2F3EB;color:#1E6B4E}.tr-wait{background:#FBEFD9;color:#8A5C12}.tr-bad{background:#F8E4DF;color:#8F3B2B}.tr-todo{background:var(--sand);color:var(--ink-2)}
.tr-bonus{display:flex;flex-direction:column;gap:2px;text-align:start;cursor:pointer}.tr-bonus b{color:var(--navy);font-size:15.5px}
.tr-final{display:flex;flex-direction:column;gap:6px;align-items:flex-start}.tr-final b{display:flex;gap:6px;align-items:center;color:var(--navy)}.tr-final span{font-size:14px;color:var(--ink-2)}.tr-final.ready{border-color:var(--teal)}
.tr-back{margin-bottom:6px}.tr-axhead{display:flex;flex-wrap:wrap;gap:14px;align-items:center;margin-bottom:16px}.tr-axhead h1{font-family:var(--display);font-size:26px;color:var(--navy)}.tr-axhead p{color:var(--ink-2)}.tr-axhead .tr-ax-st{grid-column:auto;margin:0}
.tr-reflect{margin-bottom:12px;background:var(--paper);box-shadow:none}.tr-reflect p{color:var(--ink-2);margin:4px 0 8px}
.tr-step{margin-bottom:12px}.tr-step-h{display:flex;gap:12px;align-items:center;margin-bottom:10px}.tr-sn{width:34px;height:34px;border-radius:50%;background:var(--sky);color:var(--navy);display:grid;place-items:center;font-weight:700;flex:none}
.tr-cname{display:block;font-size:17px;color:var(--navy);margin-bottom:6px}
.tr-howto{margin:8px 20px 12px 0;color:var(--ink-2);font-size:14px;line-height:1.9}
.tr-ex{background:var(--paper);border-radius:10px;padding:10px 12px;margin-top:8px}.tr-ex summary{cursor:pointer;font-weight:600;color:var(--teal)}.tr-ex p{margin-top:6px;font-size:14px;color:var(--ink-2);line-height:1.9}
.tr-pod{display:grid;grid-template-columns:minmax(0,1.3fr) minmax(0,1fr);gap:16px;align-items:start}
.tr-step-hero{overflow:hidden}
.tr-hero-b{position:relative;background:linear-gradient(170deg,#0C3A5E,#072C49);color:#fff;padding:18px 20px 16px;overflow:hidden}
.tr-hero-pat{opacity:.07;background-size:72px}
.tr-hero-r{position:relative;display:inline-flex;align-items:center;gap:6px;font-size:11.5px;font-weight:700;color:var(--sky);margin-bottom:7px}
.tr-hero-r svg{width:14px;height:14px}
.tr-hero-b h3{position:relative;font-size:19px;font-weight:700;line-height:1.45;color:#fff;margin:0}
.tr-hero-m{position:relative;display:flex;flex-wrap:wrap;gap:6px;margin-top:10px}
.tr-hero-m span{background:rgba(157,218,229,.15);border:1px solid rgba(157,218,229,.28);color:#CFE8EF;font-size:11.5px;font-weight:700;padding:3px 10px;border-radius:999px}
.tr-cta{font-size:15px;padding:11px 20px}
.tr-yt{position:relative;width:100%;max-width:380px;aspect-ratio:16/9;border-radius:12px;overflow:hidden;background:#000;border:0}.tr-yt iframe{position:absolute;inset:0;width:100%;height:100%;border:0}
.tr-yt-off{background-size:cover;background-position:center;cursor:pointer}.tr-yt-off span{position:absolute;inset:0;display:grid;place-items:center;background:rgba(7,44,73,.35)}.tr-yt-off .i{width:54px;height:54px;color:#fff}
.tr-pod-meta{display:flex;flex-direction:column;gap:4px}.tr-pod-meta b{font-size:16px;color:var(--navy)}
.tr-pn{justify-content:space-between;margin-top:8px;gap:8px;flex-wrap:wrap}
.tr-rules{margin:6px 20px 0 0;line-height:1.9;color:var(--ink-2)}
.tr-dl{display:grid;grid-template-columns:minmax(120px,max-content) 1fr;gap:6px 14px;margin:8px 0}.tr-dl dt{font-weight:600;color:var(--navy);font-size:13.5px}.tr-dl dd{margin:0;font-size:14px;line-height:1.8;white-space:pre-wrap}
.tr-cardv{margin-bottom:10px}
.tr-mx th,.tr-mx td{text-align:center}.tr-mx td:first-child,.tr-mx th:first-child{text-align:start}
.tr-dot{display:inline-block;width:14px;height:14px;border-radius:50%;background:var(--sand);vertical-align:middle}.tr-dot.p{background:#F2C77B}.tr-dot.d{background:var(--teal)}
@media(max-width:700px){.tr-pod{grid-template-columns:1fr}.tr-dl{grid-template-columns:1fr}.tr-axhead h1{font-size:22px}}
`; document.head.appendChild(st) })();

/* ================= من بلا مسار ================= */
// سؤال «مين ما عنده مسار؟» كان يُجاب بالمرور على سبع شاشات. ويُجاب هنا.
// والمسارات كلها بالإضافة اليدوية، فالغفلة عن موظفٍ واردة.
const trNoTrack = () => DB.users.filter(u => inc(u) && u.active !== false
  && (u.roles || []).includes('employee') && !myJobTracks(u.id).length);

function trNoTrackCard() {
  const L = trNoTrack(); if (!L.length) return '';
  return `<div class="card pad" style="margin-top:16px">
   <h3>بلا مسار وظيفي <span class="badge num">${num(L.length)}</span></h3>
   <div class="h-sub">المسارات على المسمّى بالإسناد اليدوي، فمن لم يُسنَد له مسارٌ لا يرى إلا «مسار التمثّل بالقرآن». اختر المسار من فوق ثم أضفهم.</div>
   <div class="row wrap" style="gap:6px;margin-top:10px">${L.map(u => `<span class="tag">${esc(u.name)}${u.title ? ` <span class="small muted">${esc(u.title)}</span>` : ''}</span>`).join('')}</div></div>`;
}

/* ---------- الموظف بلا مسار: يطلبه بزرّ ---------- */
// «إذا دخل وما لقى عنده مسار، يضغط زرًّا يصل إشعارٌ لإدارة التدريب».
// والطلب لا يُكرّر في اليوم: الإلحاح على إدارة التدريب لا يُنشئ مسارًا.
const TRQ_KEY = 'dal.trreq.';
function trAskedToday() { try { return localStorage.getItem(TRQ_KEY + S.me) === TODAY() } catch (e) { return false } }
Object.assign(ACT, {
  'tr-ask'() {
    if (trAskedToday()) return toast('وصل طلبك', 'أرسلتَه اليوم. إدارة التدريب تراه.');
    const u = ME(); if (!u) return;
    const T = tmUsers();
    if (!T.length) return toast('تعذّر الإرسال', 'لا يوجد من يستقبل الطلب في إدارة التدريب.');
    T.forEach(m => notify(m.id, `طلب مسار وظيفي: ${u.name}`, 'موظف بلا مسار وظيفي',
      `<p><b>${esc(u.name)}</b>${u.title ? ` — ${esc(u.title)}` : ''} يفيد أن مساره الوظيفي لم يُسنَد له، فلا يرى في حسابه إلا «مسار التمثّل بالقرآن».</p><p>الإسناد من «المسارات التدريبية»: اختر المسار الذي على مسمّاه ثم أضِفه.</p>`,
      'افتح المسارات', 'trackadm'));
    try { localStorage.setItem(TRQ_KEY + S.me, TODAY()) } catch (e) { }
    audit('track.request', 'tracks', '', u.name);
    toast('وصل طلبك', 'إدارة التدريب تسند لك مسارك.'); draw();
  }
});

/* البطاقة في الرئيسية: الشاشة الفاضية تُعلّم، ثم تُعطي فعلًا واحدًا */
const _homeTrack = VIEWS.home;
VIEWS.home = function () {
  const u = ME(), html = _homeTrack.apply(this, arguments);
  if (!u || !(u.roles || []).includes('employee') || myJobTracks(u.id).length) return html;
  const asked = trAskedToday();
  const card = `<section class="card pad tr-none" aria-label="مسارك التدريبي">
   <h2 class="emp-h2" style="margin:0 0 6px">${ico('flag')} ما عندك مسار وظيفي بعد</h2>
   <p class="small muted" style="line-height:1.9;margin-bottom:10px">المسار الوظيفي سلسلةُ محاور على مسمّاك، كل محور فيه دورة وحلقة وبطاقة تطبيق. تُسنده إدارة التدريب، وإلى أن يصلك تقدر تتعلّم من «مسار التمثّل بالقرآن» والمكتبة.</p>
   <div class="row wrap" style="gap:8px">
    <button class="btn" data-act="go" data-v="library">${ico('book')} افتح المكتبة</button>
    <button class="btn sec" data-act="tr-ask"${asked ? ' disabled' : ''}>${asked ? 'أُرسل الطلب اليوم' : 'أبلغ إدارة التدريب'}</button>
   </div></section>`;
  // تُوضع في عمود الجانب مع بقية البطاقات، لا فوق المهامّ
  return html.replace('<aside class="emp-side">', `<aside class="emp-side">${card}`);
};
