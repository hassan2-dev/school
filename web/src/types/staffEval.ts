/** تقييم الأداء الوظيفي — رابط الموظف لتعبئة بيانات رأس الاستمارة */

export type EmploymentType = 'ملاك' | 'عقد';
export type EvalFormType = 'admin' | 'higher' | 'technical';

export interface StaffEvalCampaign {
  token: string;
  title: string;
  evalYear: string;
  periodFrom: string;
  periodTo: string;
  directorate: string;
  department: string;
  open: boolean;
  createdAt: string;
}

export interface StaffEvalSubmission {
  id: string;
  campaignToken: string;
  formType: EvalFormType;
  periodFrom: string;
  periodTo: string;
  evalYear: string;
  directorate: string;
  department: string;
  fullName: string;
  employmentType: EmploymentType;
  jobTitle: string;
  appointmentDate: string;
  education: string;
  specialization: string;
  academicTitle: string;
  submittedAt: string;
  /** درجات المؤشرات بالترتيب */
  scores?: number[];
  /** الدرجة النهائية من 100 */
  finalScore?: number;
  /** وقت طباعة الاستمارة أو حفظها */
  printedAt?: string;
}

export const FORM_TYPE_OPTIONS: { id: EvalFormType; label: string; hint: string }[] = [
  {
    id: 'admin',
    label: 'موظف إداري',
    hint: 'الدبلوم العالي غير المعادل للماجستير فما دون',
  },
  {
    id: 'higher',
    label: 'شهادة عليا',
    hint: 'دبلوم عالي معادل للماجستير، أو ماجستير، أو دكتوراه',
  },
  {
    id: 'technical',
    label: 'فني أو حرفي أو خدمة',
    hint: 'الحرفيون، الفنيون، السائقون، الحراس الليليون، وموظفو الخدمة',
  },
];

export const EDUCATION_OPTIONS = [
  'لا يقرأ ولا يكتب',
  'يقرأ ويكتب',
  'ابتدائية',
  'متوسطة',
  'إعدادية',
  'دبلوم',
  'دبلوم عالي',
  'بكالوريوس',
  'ماجستير',
  'دكتوراه',
  'أخرى',
] as const;

export function educationOptionsFor(formType: EvalFormType): readonly string[] {
  if (formType === 'higher') return ['دبلوم عالي', 'ماجستير', 'دكتوراه', 'أخرى'];
  if (formType === 'technical') {
    return ['لا يقرأ ولا يكتب', 'يقرأ ويكتب', 'ابتدائية', 'متوسطة', 'إعدادية', 'دبلوم', 'بكالوريوس', 'أخرى'];
  }
  return ['لا يقرأ ولا يكتب', 'يقرأ ويكتب', 'ابتدائية', 'متوسطة', 'إعدادية', 'دبلوم', 'دبلوم عالي', 'بكالوريوس', 'أخرى'];
}

export function formTypeLabel(formType: EvalFormType): string {
  return FORM_TYPE_OPTIONS.find((item) => item.id === formType)?.label ?? 'موظف إداري';
}
