/** مؤشرات استمارات تقييم الأداء الوظيفي — المجموع 100 */

import type { EvalFormType } from '../types/staffEval';

export interface EvalIndicator {
  text: string;
  max: number;
}

export interface EvalSection {
  id: string;
  title: string;
  max: number;
  items: EvalIndicator[];
}

export interface EvalFormTemplate {
  id: EvalFormType;
  pages: number;
  imageBase: string;
  sections: EvalSection[];
  floors: number[];
}

export const EVAL_SECTIONS: EvalSection[] = [
  {
    id: 'professional',
    title: 'أولاً / مجال التطوير المهني (28 درجة)',
    max: 28,
    items: [
      { text: 'يمتلك المعرفة الكافية بطبيعة المهام الموكلة إليه.', max: 4 },
      { text: 'يحرص على الالتزام بمعايير الجودة والدقة في العمل.', max: 4 },
      { text: 'ينجز المهام والواجبات الموكلة إليه في الأوقات المحددة.', max: 4 },
      { text: 'يتكيف مع المتغيرات الجديدة التي تطرأ في بيئة العمل.', max: 4 },
      { text: 'يسعى إلى تطوير مهاراته وزيادة معارفه بنحو مستمر.', max: 4 },
      { text: 'يتمتع بالحماس والمثابرة عند أداء مهامه.', max: 4 },
      { text: 'يتقبل النقد البناء بروح إيجابية.', max: 4 },
    ],
  },
  {
    id: 'behavior',
    title: 'ثانياً / مجال السلوك المؤسسي (28 درجة)',
    max: 28,
    items: [
      { text: 'يلتزم بأوقات الحضور والانصراف الرسمية.', max: 4 },
      { text: 'يلتزم بالأنظمة والتعليمات المتعلقة بسير العمل.', max: 4 },
      { text: 'يشارك بفاعلية في الاجتماعات والمناقشات الدورية.', max: 4 },
      { text: 'يلتزم بأخلاقيات المهنة في جميع تعاملاته.', max: 4 },
      { text: 'يتحلى بالصبر والهدوء عند مواجهة المواقف الصعبة.', max: 4 },
      { text: 'يبدي استعداداً لتحمل مسؤوليات إضافية عند الحاجة.', max: 4 },
      { text: 'يعبر عن آرائه وأفكاره بأسلوب واضح ومهني.', max: 4 },
    ],
  },
  {
    id: 'relations',
    title: 'ثالثاً / مجال العلاقات الإنسانية (20 درجة)',
    max: 20,
    items: [
      { text: 'يحرص على إقامة علاقات إيجابية مع رؤسائه وزملائه في العمل.', max: 5 },
      { text: 'يتعاون بفاعلية مع زملائه لإنجاز المهام المشتركة.', max: 5 },
      { text: 'يشارك معارفه وخبراته مع زملائه لتعزيز التعاون وروح الفريق.', max: 5 },
      { text: 'يحترم وجهات نظر زملائه ويتعامل معها بإيجابية.', max: 5 },
    ],
  },
  {
    id: 'e-admin',
    title: 'رابعاً / مجال الإدارة الإلكترونية (16 درجة)',
    max: 16,
    items: [
      { text: 'يمتلك القدرة على استعمال البرامج الإلكترونية المكتبية.', max: 4 },
      { text: 'يمتلك القدرة على تخزين البيانات إلكترونياً وتنظيمها ومعالجتها.', max: 4 },
      {
        text: 'يمتلك القدرة على استعمال برامج وتطبيقات الاجتماعات الافتراضية للتواصل مع الرؤساء والزملاء في العمل ومشاركة المحتوى الرقمي.',
        max: 4,
      },
      { text: 'يمتلك القدرة على إعداد استمارات إلكترونية لجمع البيانات وتحليلها واستخلاص النتائج.', max: 4 },
    ],
  },
  {
    id: 'activities',
    title: 'خامساً / مجال النشاطات والإنجازات (8 درجات)',
    max: 8,
    items: [
      {
        text: 'نشر بحث علمي أو مقالة علمية، أو تأليف أو ترجمة كتاب، أو إعداد دليل استرشادي، أو المشاركة في إعداد دراسة جدوى اقتصادية.',
        max: 2,
      },
      { text: 'المشاركة في لجنة وزارية أو إدارية، أو لجنة علمية أو تحضيرية في مؤتمر علمي.', max: 2 },
      { text: 'إلقاء محاضرة في دورة تدريبية أو ندوة علمية أو ورشة عمل.', max: 2 },
      {
        text: 'تنفيذ حملات توعوية تهدف إلى الوقاية من الأمراض والأوبئة، أو مكافحة المخدرات والإدمان، أو تعزيز السلامة والأمان، أو حماية البيئة، أو القضاء على الأمية، أو معالجة المشكلات الأسرية، أو ترسيخ مبادئ النزاهة ومكافحة الفساد، أو دعم الصناعة الوطنية العراقية.',
        max: 2,
      },
    ],
  },
];

const HIGHER_SECTIONS: EvalSection[] = [
  {
    id: 'professional',
    title: 'أولاً / مجال التطوير المهني (32 درجة)',
    max: 32,
    items: [
      { text: 'يمتلك المعرفة الكافية بطبيعة المهام الموكلة إليه.', max: 4 },
      { text: 'يحرص على الالتزام بمعايير الجودة والدقة في العمل.', max: 4 },
      { text: 'ينجز المهام والواجبات الموكلة إليه في الأوقات المحددة.', max: 4 },
      { text: 'يتكيف مع المتغيرات الجديدة التي تطرأ في بيئة العمل.', max: 4 },
      { text: 'يسعى إلى تطوير مهاراته وزيادة معارفه بنحو مستمر.', max: 4 },
      { text: 'يتمتع بالحماس والمثابرة عند أداء مهامه.', max: 4 },
      { text: 'يتقبل النقد البناء بروح إيجابية.', max: 4 },
      { text: 'يسهم في نشر ثقافة البحث العلمي ودعم مسارات التطوير المهني.', max: 4 },
    ],
  },
  {
    id: 'behavior',
    title: 'ثانياً / مجال السلوك المؤسسي (21 درجة)',
    max: 21,
    items: [
      { text: 'يلتزم بأوقات الحضور والانصراف الرسمية.', max: 3 },
      { text: 'يلتزم بالأنظمة والتعليمات المتعلقة بسير العمل.', max: 3 },
      { text: 'يشارك بفاعلية في الاجتماعات والمناقشات الدورية.', max: 3 },
      { text: 'يلتزم بأخلاقيات المهنة في جميع تعاملاته.', max: 3 },
      { text: 'يتحلى بالصبر والهدوء عند مواجهة المواقف الصعبة.', max: 3 },
      { text: 'يبدي استعداداً لتحمل مسؤوليات إضافية عند الحاجة.', max: 3 },
      { text: 'يعبر عن آرائه وأفكاره بأسلوب واضح ومهني.', max: 3 },
    ],
  },
  {
    id: 'relations',
    title: 'ثالثاً / مجال العلاقات الإنسانية (15 درجة)',
    max: 15,
    items: [
      { text: 'يحرص على إقامة علاقات إيجابية مع رؤسائه وزملائه في العمل.', max: 3 },
      { text: 'يتعاون بفاعلية مع زملائه لإنجاز المهام المشتركة.', max: 3 },
      { text: 'يشارك معارفه وخبراته مع زملائه لتعزيز التعاون وروح الفريق.', max: 3 },
      { text: 'يحترم وجهات نظر زملائه ويتعامل معها بإيجابية.', max: 3 },
      { text: 'يتجنب استعمال مؤهلاته العلمية كوسيلة للتمييز أو الاستبداد بالرأي.', max: 3 },
    ],
  },
  {
    id: 'e-admin',
    title: 'رابعاً / مجال الإدارة الإلكترونية (16 درجة)',
    max: 16,
    items: [
      { text: 'يمتلك القدرة على استعمال البرامج الإلكترونية المكتبية.', max: 4 },
      { text: 'يمتلك القدرة على تخزين البيانات إلكترونياً وتنظيمها ومعالجتها.', max: 4 },
      {
        text: 'يمتلك القدرة على استعمال برامج وتطبيقات الاجتماعات الافتراضية للتواصل مع الرؤساء والزملاء في العمل ومشاركة المحتوى الرقمي.',
        max: 4,
      },
      { text: 'يمتلك القدرة على إعداد استمارات إلكترونية لجمع البيانات وتحليلها واستخلاص النتائج.', max: 4 },
    ],
  },
  {
    id: 'activities',
    title: 'خامساً / مجال النشاطات والإنجازات (16 درجة)',
    max: 16,
    items: [
      {
        text: 'نشر بحث علمي أو مقالة علمية، أو تأليف أو ترجمة كتاب، أو إعداد دليل استرشادي، أو المشاركة في إعداد دراسة جدوى اقتصادية.',
        max: 5,
      },
      { text: 'المشاركة في لجنة وزارية أو إدارية، أو لجنة علمية أو تحضيرية في مؤتمر علمي.', max: 5 },
      { text: 'إلقاء محاضرة في دورة تدريبية أو ندوة علمية أو ورشة عمل.', max: 3 },
      {
        text: 'تنفيذ حملات توعوية تهدف إلى الوقاية من الأمراض والأوبئة، أو مكافحة المخدرات والإدمان، أو تعزيز السلامة والأمان، أو حماية البيئة، أو القضاء على الأمية، أو معالجة المشكلات الأسرية، أو ترسيخ مبادئ النزاهة ومكافحة الفساد، أو دعم الصناعة الوطنية العراقية.',
        max: 3,
      },
    ],
  },
];

const TECHNICAL_SECTIONS: EvalSection[] = [
  {
    id: 'professional',
    title: 'أولاً / المجال المهني (45 درجة)',
    max: 45,
    items: [
      { text: 'يلتزم بالدوام ويحترم مواعيد العمل.', max: 5 },
      { text: 'ينفذ التوجيهات ويتبع التعليمات بدقة وجدية.', max: 5 },
      { text: 'ينجز المهام الموكلة إليه في الوقت المحدد.', max: 5 },
      { text: 'يمتلك القدرة على تحمل مسؤوليات أكبر.', max: 5 },
      { text: 'يلتزم بتعليمات المسؤول المباشر.', max: 5 },
      { text: 'يحترم قواعد وآداب السلوك العام.', max: 5 },
      { text: 'يقبل على العمل بمثابرة وحماس.', max: 5 },
      { text: 'يبادر بتقديم أفكار جديدة لتحسين إجراءات العمل.', max: 5 },
      { text: 'يتقبل التغيرات في بيئة العمل ويتكيف معها.', max: 5 },
    ],
  },
  {
    id: 'technical',
    title: 'ثانياً / المجال الفني (30 درجة)',
    max: 30,
    items: [
      { text: 'ينجز العمل بجودة عالية ودقة دون أخطاء.', max: 5 },
      { text: 'يعرف الأسس الفنية المتعلقة بعمله.', max: 5 },
      { text: 'يمتلك القدرة على تجاوز صعوبات العمل.', max: 5 },
      { text: 'يفهم معايير السلامة المهنية وسبل الوقاية من مخاطر العمل.', max: 5 },
      { text: 'يحافظ على المعدات والأدوات المستخدمة في العمل.', max: 5 },
      { text: 'ينجز الأعمال بكفاءة دون الرجوع المتكرر إلى المسؤول المباشر.', max: 5 },
    ],
  },
  {
    id: 'relations',
    title: 'ثالثاً / مجال العلاقات الإنسانية (25 درجة)',
    max: 25,
    items: [
      { text: 'يتعامل بأخلاق مهنية عالية مع مسؤوليه المباشرين.', max: 5 },
      { text: 'يقيم علاقات إيجابية مع زملائه في العمل.', max: 5 },
      { text: 'يتحلى بروح التعاون والمساعدة في العمل.', max: 5 },
      { text: 'يتقبل الآراء المختلفة ويحترم التنوع الثقافي والفكري.', max: 5 },
      { text: 'يحسن التعامل مع المستفيدين من الخدمة التي يشارك في تقديمها.', max: 5 },
    ],
  },
];

export const FORM_TEMPLATES: Record<EvalFormType, EvalFormTemplate> = {
  admin: {
    id: 'admin',
    pages: 3,
    imageBase: '/eval-form',
    sections: EVAL_SECTIONS,
    floors: [21, 21, 16, 12, 5],
  },
  higher: {
    id: 'higher',
    pages: 3,
    imageBase: '/eval-form/higher',
    sections: HIGHER_SECTIONS,
    floors: [24, 15, 11, 12, 12],
  },
  technical: {
    id: 'technical',
    pages: 2,
    imageBase: '/eval-form/technical',
    sections: TECHNICAL_SECTIONS,
    floors: [34, 22, 19],
  },
};

export function formTemplate(formType: EvalFormType | undefined): EvalFormTemplate {
  return FORM_TEMPLATES[formType ?? 'admin'];
}

export const EVAL_INDICATORS = EVAL_SECTIONS.flatMap((section) => section.items);
export const EVAL_MAX_TOTAL = EVAL_SECTIONS.reduce((sum, section) => sum + section.max, 0);
export const GOOD_SCORE_MIN = 75;
export const GOOD_SCORE_MAX = 80;

function randInt(min: number, max: number): number {
  return min + Math.floor(Math.random() * (max - min + 1));
}

function sum(values: number[]): number {
  return values.reduce((total, value) => total + value, 0);
}

function sectionScore(scores: number[], sections: EvalSection[], sectionIndex: number): number {
  let offset = 0;
  for (let i = 0; i < sectionIndex; i++) offset += sections[i].items.length;
  return sections[sectionIndex].items.reduce((total, _item, idx) => total + (scores[offset + idx] || 0), 0);
}

export function scoresAreValid(
  scores: unknown,
  finalScore: unknown,
  formType: EvalFormType = 'admin',
): scores is number[] {
  const indicators = formTemplate(formType).sections.flatMap((section) => section.items);
  if (!Array.isArray(scores) || scores.length !== indicators.length) return false;
  if (typeof finalScore !== 'number') return false;
  const okItems = scores.every(
    (value, idx) => Number.isInteger(value) && value >= 0 && value <= indicators[idx].max,
  );
  return okItems && sum(scores) === finalScore && finalScore >= GOOD_SCORE_MIN && finalScore <= GOOD_SCORE_MAX;
}

function minScore(max: number, formType: EvalFormType): number {
  if (formType === 'technical') return 3;
  if (max === 2) return 1;
  if (max === 5) return 4;
  if (max === 3) return 2;
  return 3;
}

function fillSection(items: EvalIndicator[], target: number, formType: EvalFormType): number[] {
  const scores = items.map((item) => minScore(item.max, formType));
  let guard = 0;
  while (sum(scores) < target && guard < 200) {
    guard += 1;
    const open = scores
      .map((value, idx) => (value < items[idx].max ? idx : -1))
      .filter((idx) => idx >= 0);
    if (open.length === 0) break;
    scores[open[randInt(0, open.length - 1)]] += 1;
  }
  return scores;
}

function pickSectionTargets(total: number, formType: EvalFormType): number[] {
  const template = formTemplate(formType);
  const floors = template.floors;
  const caps = template.sections.map((section) => section.max);
  const targets = [...floors];
  let left = total - sum(floors);
  let guard = 0;
  while (left > 0 && guard < 200) {
    guard += 1;
    const open = targets
      .map((value, idx) => (value < caps[idx] ? idx : -1))
      .filter((idx) => idx >= 0);
    if (open.length === 0) break;
    const idx = open[randInt(0, open.length - 1)];
    targets[idx] += 1;
    left -= 1;
  }
  return targets;
}

/** درجات عشوائية الشكل، والمجموع النهائي بين 75 و 80 */
export function generateGoodScores(formType: EvalFormType = 'admin'): { scores: number[]; finalScore: number } {
  const template = formTemplate(formType);
  const target = randInt(GOOD_SCORE_MIN, GOOD_SCORE_MAX);
  const sectionTargets = pickSectionTargets(target, formType);
  const scores = template.sections.flatMap((section, idx) =>
    fillSection(section.items, sectionTargets[idx], formType),
  );
  return { scores, finalScore: sum(scores) };
}

export function sectionTotals(
  scores: number[],
  formType: EvalFormType = 'admin',
): { title: string; max: number; score: number }[] {
  const sections = formTemplate(formType).sections;
  return sections.map((section, idx) => ({
    title: section.title,
    max: section.max,
    score: sectionScore(scores, sections, idx),
  }));
}

export function scoreLabel(finalScore: number): string {
  if (finalScore >= 90) return 'امتياز';
  if (finalScore >= 80) return 'جيد جداً';
  if (finalScore >= 70) return 'جيد';
  if (finalScore >= 60) return 'متوسط';
  return 'مقبول';
}

const ONES = ['صفر', 'واحد', 'اثنان', 'ثلاثة', 'أربعة', 'خمسة', 'ستة', 'سبعة', 'ثمانية', 'تسعة'];
const TENS = ['', 'عشرة', 'عشرون', 'ثلاثون', 'أربعون', 'خمسون', 'ستون', 'سبعون', 'ثمانون', 'تسعون'];
const TEENS = [
  'عشرة',
  'أحد عشر',
  'اثنا عشر',
  'ثلاثة عشر',
  'أربعة عشر',
  'خمسة عشر',
  'ستة عشر',
  'سبعة عشر',
  'ثمانية عشر',
  'تسعة عشر',
];

/** الدرجة كتابة كما تُكتب في استمارة التقييم */
export function scoreInWords(value: number): string {
  const n = Math.max(0, Math.min(100, Math.round(value)));
  if (n === 100) return 'مائة';
  if (n < 10) return ONES[n];
  if (n < 20) return TEENS[n - 10];
  const ten = Math.floor(n / 10);
  const one = n % 10;
  if (one === 0) return TENS[ten];
  return `${ONES[one]} و${TENS[ten]}`;
}

export const PENALTY_TYPES = [
  { name: 'لفت نظر', deduct: 3, unit: 'درجات' },
  { name: 'الإنذار', deduct: 5, unit: 'درجات' },
  { name: 'قطع الراتب', deduct: 7, unit: 'درجات' },
  { name: 'التوبيخ', deduct: 11, unit: 'درجة' },
  { name: 'إنقاص الراتب', deduct: 13, unit: 'درجة' },
  { name: 'تنزيل الدرجة', deduct: 15, unit: 'درجة' },
] as const;

export const FINAL_RESULT_ROWS = [
  'مجال التطوير المهني',
  'مجال السلوك المؤسسي',
  'مجال العلاقات الإنسانية',
  'مجال الإدارة الإلكترونية',
  'مجال النشاطات والإنجازات',
] as const;
