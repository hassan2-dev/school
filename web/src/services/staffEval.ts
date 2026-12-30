import { doc, getDoc, runTransaction } from 'firebase/firestore';
import { db, isFirebaseConfigured } from '../lib/firebase';
import { nowIso } from '../lib/normalize';
import { generateGoodScores, scoresAreValid } from '../lib/staffEvalScores';
import type {
  EmploymentType,
  EvalFormType,
  StaffEvalCampaign,
  StaffEvalSubmission,
} from '../types/staffEval';

/** نفس مستند المدرسة المفتوح حالياً في قواعد Firestore */
const SNAPSHOT = ['schoolData', 'main'] as const;

interface StaffEvalCloud {
  campaigns: StaffEvalCampaign[];
  submissions: StaffEvalSubmission[];
}

function requireDb() {
  if (!isFirebaseConfigured || !db) {
    throw new Error('Firebase غير متصل — لا يمكن حفظ بيانات التقييم');
  }
  return db;
}

function rulesHint(err: unknown): string {
  const msg = err instanceof Error ? err.message : 'حدث خطأ';
  if (/permission|insufficient/i.test(msg)) {
    return 'قواعد Firestore تمنع الحفظ — تأكد أن مستند schoolData/main مسموح للقراءة والكتابة';
  }
  return msg;
}

function makeToken(): string {
  return crypto.randomUUID().replace(/-/g, '').slice(0, 20);
}

function asCampaign(raw: unknown): StaffEvalCampaign | null {
  if (!raw || typeof raw !== 'object') return null;
  const data = raw as Record<string, unknown>;
  const token = String(data.token || '');
  if (!token) return null;
  return {
    token,
    title: String(data.title || 'تقييم الأداء الوظيفي'),
    evalYear: String(data.evalYear || ''),
    periodFrom: String(data.periodFrom || ''),
    periodTo: String(data.periodTo || ''),
    directorate: String(data.directorate || ''),
    department: String(data.department || ''),
    open: data.open !== false,
    createdAt: String(data.createdAt || ''),
  };
}

function asFormType(raw: unknown): EvalFormType {
  if (raw === 'higher' || raw === 'technical') return raw;
  return 'admin';
}

function asSubmission(raw: unknown): StaffEvalSubmission | null {
  if (!raw || typeof raw !== 'object') return null;
  const data = raw as Record<string, unknown>;
  const id = String(data.id || '');
  if (!id) return null;
  const employmentType: EmploymentType = data.employmentType === 'عقد' ? 'عقد' : 'ملاك';
  const submission: StaffEvalSubmission = {
    id,
    campaignToken: String(data.campaignToken || ''),
    formType: asFormType(data.formType),
    periodFrom: String(data.periodFrom || ''),
    periodTo: String(data.periodTo || ''),
    evalYear: String(data.evalYear || ''),
    directorate: String(data.directorate || ''),
    department: String(data.department || ''),
    fullName: String(data.fullName || ''),
    employmentType,
    jobTitle: String(data.jobTitle || ''),
    appointmentDate: String(data.appointmentDate || ''),
    education: String(data.education || ''),
    specialization: String(data.specialization || ''),
    academicTitle: String(data.academicTitle || ''),
    submittedAt: String(data.submittedAt || ''),
  };
  if (Array.isArray(data.scores)) submission.scores = data.scores.map((n) => Number(n));
  if (typeof data.finalScore === 'number') submission.finalScore = data.finalScore;
  if (typeof data.printedAt === 'string' && data.printedAt) submission.printedAt = data.printedAt;
  return submission;
}

/** Firestore يرفض undefined، لذلك نحذف الحقول الاختيارية الفارغة قبل الكتابة */
function cloudPayload(cloud: StaffEvalCloud): StaffEvalCloud {
  return {
    campaigns: cloud.campaigns,
    submissions: cloud.submissions.map((submission) => {
      const next: StaffEvalSubmission = { ...submission };
      if (!Array.isArray(next.scores)) delete next.scores;
      if (typeof next.finalScore !== 'number') delete next.finalScore;
      if (!next.printedAt) delete next.printedAt;
      return next;
    }),
  };
}

function withScores(submission: StaffEvalSubmission): StaffEvalSubmission {
  if (scoresAreValid(submission.scores, submission.finalScore, submission.formType)) return submission;
  const generated = generateGoodScores(submission.formType);
  return { ...submission, scores: generated.scores, finalScore: generated.finalScore };
}

function readCloud(data: Record<string, unknown> | undefined): StaffEvalCloud {
  const staff = (data?.staffEval || {}) as Record<string, unknown>;
  const campaigns = Array.isArray(staff.campaigns)
    ? staff.campaigns.map(asCampaign).filter((c): c is StaffEvalCampaign => Boolean(c))
    : [];
  const submissions = Array.isArray(staff.submissions)
    ? staff.submissions.map(asSubmission).filter((s): s is StaffEvalSubmission => Boolean(s))
    : [];
  return { campaigns, submissions };
}

export function staffEvalLink(token: string): string {
  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  return `${origin}/eval/${token}`;
}

async function loadCloud(): Promise<StaffEvalCloud> {
  const firestore = requireDb();
  try {
    const snap = await getDoc(doc(firestore, ...SNAPSHOT));
    return readCloud(snap.exists() ? (snap.data() as Record<string, unknown>) : undefined);
  } catch (err) {
    throw new Error(rulesHint(err));
  }
}

async function mutateCloud(mutator: (current: StaffEvalCloud) => StaffEvalCloud): Promise<StaffEvalCloud> {
  const firestore = requireDb();
  try {
    return await runTransaction(firestore, async (tx) => {
      const ref = doc(firestore, ...SNAPSHOT);
      const snap = await tx.get(ref);
      const current = readCloud(snap.exists() ? (snap.data() as Record<string, unknown>) : undefined);
      const next = mutator(current);
      tx.set(
        ref,
        {
          staffEval: cloudPayload(next),
          staffEvalUpdatedAt: nowIso(),
        },
        { merge: true },
      );
      return next;
    });
  } catch (err) {
    throw new Error(rulesHint(err));
  }
}

export const staffEvalService = {
  async listCampaigns(): Promise<StaffEvalCampaign[]> {
    const cloud = await loadCloud();
    return [...cloud.campaigns].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  },

  async getCampaign(token: string): Promise<StaffEvalCampaign | null> {
    const cloud = await loadCloud();
    return cloud.campaigns.find((c) => c.token === token) ?? null;
  },

  async createCampaign(input: {
    title: string;
    evalYear: string;
    periodFrom: string;
    periodTo: string;
    directorate: string;
    department: string;
  }): Promise<StaffEvalCampaign> {
    const campaign: StaffEvalCampaign = {
      token: makeToken(),
      title: input.title.trim() || 'تقييم الأداء الوظيفي',
      evalYear: input.evalYear.trim(),
      periodFrom: input.periodFrom,
      periodTo: input.periodTo,
      directorate: input.directorate.trim(),
      department: input.department.trim(),
      open: true,
      createdAt: nowIso(),
    };
    await mutateCloud((current) => ({
      ...current,
      campaigns: [campaign, ...current.campaigns],
    }));
    return campaign;
  },

  async setOpen(token: string, open: boolean): Promise<void> {
    await mutateCloud((current) => ({
      ...current,
      campaigns: current.campaigns.map((c) => (c.token === token ? { ...c, open } : c)),
    }));
  },

  async listSubmissions(token: string): Promise<StaffEvalSubmission[]> {
    const cloud = await loadCloud();
    const list = cloud.submissions.filter((s) => s.campaignToken === token);
    const missing = list.some((s) => !scoresAreValid(s.scores, s.finalScore, s.formType));
    if (missing) {
      const next = await mutateCloud((current) => ({
        ...current,
        submissions: current.submissions.map((s) =>
          s.campaignToken === token ? withScores(s) : s,
        ),
      }));
      return next.submissions
        .filter((s) => s.campaignToken === token)
        .sort((a, b) => a.fullName.localeCompare(b.fullName, 'ar'));
    }
    return list.sort((a, b) => a.fullName.localeCompare(b.fullName, 'ar'));
  },

  async getSubmission(id: string): Promise<StaffEvalSubmission | null> {
    const cloud = await loadCloud();
    const found = cloud.submissions.find((s) => s.id === id);
    if (!found) return null;
    if (scoresAreValid(found.scores, found.finalScore, found.formType)) return found;
    const next = await mutateCloud((current) => ({
      ...current,
      submissions: current.submissions.map((s) => (s.id === id ? withScores(s) : s)),
    }));
    return next.submissions.find((s) => s.id === id) ?? null;
  },

  async regenerateScores(id: string): Promise<StaffEvalSubmission> {
    const cloud = await loadCloud();
    const current = cloud.submissions.find((s) => s.id === id);
    if (!current) throw new Error('لم يتم العثور على بيانات الموظف');
    const generated = generateGoodScores(current.formType);
    const next = await mutateCloud((state) => ({
      ...state,
      submissions: state.submissions.map((s) =>
        s.id === id ? { ...s, scores: generated.scores, finalScore: generated.finalScore } : s,
      ),
    }));
    const found = next.submissions.find((s) => s.id === id);
    if (!found) throw new Error('لم يتم العثور على بيانات الموظف');
    return found;
  },

  async submit(
    campaign: StaffEvalCampaign,
    input: {
      formType: EvalFormType;
      fullName: string;
      employmentType: EmploymentType;
      jobTitle: string;
      appointmentDate: string;
      education: string;
      specialization: string;
      academicTitle: string;
    },
  ): Promise<StaffEvalSubmission> {
    const generated = generateGoodScores(input.formType);
    const submission: StaffEvalSubmission = {
      id: crypto.randomUUID(),
      campaignToken: campaign.token,
      formType: input.formType,
      periodFrom: campaign.periodFrom,
      periodTo: campaign.periodTo,
      evalYear: campaign.evalYear.trim(),
      directorate: campaign.directorate.trim(),
      department: campaign.department.trim(),
      fullName: input.fullName.trim(),
      employmentType: input.employmentType,
      jobTitle: input.jobTitle.trim(),
      appointmentDate: input.appointmentDate,
      education: input.education.trim(),
      specialization: input.specialization.trim(),
      academicTitle: input.academicTitle.trim(),
      submittedAt: nowIso(),
      scores: generated.scores,
      finalScore: generated.finalScore,
    };

    let saved = submission;
    await mutateCloud((current) => {
      const live = current.campaigns.find((c) => c.token === campaign.token);
      if (!live) throw new Error('هذا الرابط غير صالح');
      if (!live.open) throw new Error('رابط التقييم مغلق حالياً');
      saved = {
        ...submission,
        periodFrom: live.periodFrom,
        periodTo: live.periodTo,
        evalYear: live.evalYear,
        directorate: live.directorate,
        department: live.department,
      };
      return {
        ...current,
        submissions: [...current.submissions, saved],
      };
    });

    return saved;
  },

  async updateSubmission(
    id: string,
    input: {
      formType: EvalFormType;
      fullName: string;
      employmentType: EmploymentType;
      jobTitle: string;
      appointmentDate: string;
      education: string;
      specialization: string;
      academicTitle: string;
    },
  ): Promise<StaffEvalSubmission> {
    let saved: StaffEvalSubmission | null = null;
    await mutateCloud((current) => {
      const existing = current.submissions.find((s) => s.id === id);
      if (!existing) throw new Error('لم يتم العثور على بيانات الموظف');
      const live = current.campaigns.find((c) => c.token === existing.campaignToken);
      if (!live) throw new Error('هذا الرابط غير صالح');
      const formChanged = existing.formType !== input.formType;
      const generated = formChanged ? generateGoodScores(input.formType) : null;
      saved = {
        ...existing,
        formType: input.formType,
        periodFrom: live.periodFrom,
        periodTo: live.periodTo,
        evalYear: live.evalYear,
        directorate: live.directorate,
        department: live.department,
        fullName: input.fullName.trim(),
        employmentType: input.employmentType,
        jobTitle: input.jobTitle.trim(),
        appointmentDate: input.appointmentDate,
        education: input.education.trim(),
        specialization: input.formType === 'technical' ? '' : input.specialization.trim(),
        academicTitle: input.formType === 'higher' ? input.academicTitle.trim() : '',
        scores: generated?.scores ?? existing.scores,
        finalScore: generated?.finalScore ?? existing.finalScore,
      };
      return {
        ...current,
        submissions: current.submissions.map((s) => (s.id === id ? saved! : s)),
      };
    });
    if (!saved) throw new Error('تعذر تعديل بيانات الموظف');
    return saved;
  },

  async markPrinted(id: string): Promise<void> {
    await mutateCloud((current) => {
      const existing = current.submissions.find((s) => s.id === id);
      if (!existing) throw new Error('لم يتم العثور على بيانات الموظف');
      if (existing.printedAt) return current;
      return {
        ...current,
        submissions: current.submissions.map((s) =>
          s.id === id ? { ...s, printedAt: nowIso() } : s,
        ),
      };
    });
  },

  async deleteSubmission(id: string): Promise<void> {
    await mutateCloud((current) => ({
      ...current,
      submissions: current.submissions.filter((s) => s.id !== id),
    }));
  },

  async deleteCampaign(token: string): Promise<void> {
    await mutateCloud((current) => ({
      campaigns: current.campaigns.filter((c) => c.token !== token),
      submissions: current.submissions.filter((s) => s.campaignToken !== token),
    }));
  },
};
