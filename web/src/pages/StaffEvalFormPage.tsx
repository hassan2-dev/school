import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { useParams } from 'react-router-dom';
import { staffEvalService } from '../services/staffEval';
import {
  FORM_TYPE_OPTIONS,
  educationOptionsFor,
  formTypeLabel,
  type EmploymentType,
  type EvalFormType,
  type StaffEvalCampaign,
  type StaffEvalSubmission,
} from '../types/staffEval';

const emptyPersonal = {
  fullName: '',
  employmentType: 'ملاك' as EmploymentType,
  jobTitle: '',
  appointmentDate: '',
  education: '',
  specialization: '',
  academicTitle: '',
};

export function StaffEvalFormPage() {
  const { token = '' } = useParams();
  const [campaign, setCampaign] = useState<StaffEvalCampaign | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<StaffEvalSubmission | null>(null);

  const [personal, setPersonal] = useState(emptyPersonal);
  const [formType, setFormType] = useState<EvalFormType | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      setError('');
      try {
        const found = await staffEvalService.getCampaign(token);
        if (cancelled) return;
        if (!found) {
          setError('هذا الرابط غير صالح أو انتهت صلاحيته');
          setCampaign(null);
          return;
        }
        setCampaign(found);
        const savedId = localStorage.getItem(editKey(token));
        if (savedId) {
          const previous = await staffEvalService.getSubmission(savedId);
          if (!cancelled && previous && previous.campaignToken === token) setDone(previous);
          if (!previous) localStorage.removeItem(editKey(token));
        }
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : 'تعذر فتح الاستمارة');
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, [token]);

  function startEdit(submission: StaffEvalSubmission) {
    setEditingId(submission.id);
    setFormType(submission.formType);
    setPersonal({
      fullName: submission.fullName,
      employmentType: submission.employmentType,
      jobTitle: submission.jobTitle,
      appointmentDate: submission.appointmentDate,
      education: submission.education,
      specialization: submission.specialization,
      academicTitle: submission.academicTitle,
    });
    setDone(null);
    setError('');
  }

  function startFresh() {
    localStorage.removeItem(editKey(token));
    setEditingId(null);
    setDone(null);
    setFormType(null);
    setPersonal(emptyPersonal);
    setError('');
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!campaign) return;
    if (!formType) {
      setError('اختر نوع الاستمارة أولاً');
      return;
    }
    if (!personal.fullName.trim() || !personal.jobTitle.trim() || !personal.education.trim()) {
      setError('أكمل الاسم الرباعي والعنوان الوظيفي والتحصيل الدراسي');
      return;
    }
    if (formType !== 'technical' && !personal.specialization.trim()) {
      setError('أكمل التخصص');
      return;
    }
    if (formType === 'higher' && !personal.academicTitle.trim()) {
      setError('أكمل اللقب العلمي');
      return;
    }
    setBusy(true);
    setError('');
    try {
      const saved = editingId
        ? await staffEvalService.updateSubmission(editingId, { ...personal, formType })
        : await staffEvalService.submit(campaign, { ...personal, formType });
      localStorage.setItem(editKey(token), saved.id);
      setEditingId(null);
      setDone(saved);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر إرسال البيانات');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#f3efe6] px-4 py-8">
      <div className="mx-auto max-w-3xl">
        <header className="mb-6 text-center">
          <p className="text-sm text-[#5c4a32]">جمهورية العراق · وزارة التربية</p>
          <h1 className="mt-2 font-display text-3xl font-bold text-[#3d2f1f]">
            استمارة تقييم الأداء الوظيفي
          </h1>
          <p className="mt-2 text-sm text-[#5c4a32]">
            {formType ? formTypeLabel(formType) : 'اختر نوع الاستمارة حسب عملك، وبعدها عبّئ معلوماتك'}
          </p>
        </header>

        {loading && (
          <p className="rounded-2xl bg-white p-6 text-center text-sm text-[#5c4a32]">جاري فتح الاستمارة...</p>
        )}

        {!loading && error && !campaign && (
          <p className="rounded-2xl bg-white p-6 text-center text-sm font-semibold text-[var(--color-danger)]">
            {error}
          </p>
        )}

        {!loading && campaign && !campaign.open && !done && (
          <p className="rounded-2xl bg-white p-6 text-center text-sm font-semibold text-[var(--color-warn)]">
            رابط التقييم مغلق حالياً. راجع إدارة المدرسة.
          </p>
        )}

        {!loading && done && (
          <SuccessCard
            data={done}
            canEdit={Boolean(campaign?.open)}
            onEdit={() => startEdit(done)}
            onFresh={startFresh}
          />
        )}

        {!loading && campaign?.open && !done && !formType && (
          <div className="rounded-2xl border border-[#cbb892] bg-white p-5 shadow-lg">
            <p className="mb-4 text-center text-sm font-semibold text-[#3d2f1f]">اختار الاستمارة الخاصة بيك</p>
            <div className="grid gap-3">
              {FORM_TYPE_OPTIONS.map((option) => (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => setFormType(option.id)}
                  className="rounded-xl border border-[#d7c7a6] bg-[#fbf7ef] px-4 py-3 text-right"
                >
                  <span className="block font-bold text-[#3d2f1f]">{option.label}</span>
                  <span className="mt-1 block text-xs text-[#5c4a32]">{option.hint}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {!loading && campaign?.open && !done && formType && (
          <form onSubmit={(e) => void onSubmit(e)} className="overflow-hidden rounded-2xl border border-[#cbb892] bg-white shadow-lg">
            <div className="border-b border-[#cbb892] bg-[#efe4cf] px-5 py-4 text-center">
              <p className="font-display text-xl font-bold text-[#3d2f1f]">{campaign.title}</p>
              <p className="mt-1 text-sm text-[#5c4a32]">
                {formTypeLabel(formType)} · {editingId ? 'عدّل المعلومات ثم احفظ' : 'عبّئ المعلومات ثم اضغط إرسال'}
              </p>
              <button
                type="button"
                className="mt-2 text-xs font-semibold text-[#8a6a3b]"
                onClick={() => setFormType(null)}
              >
                تغيير نوع الاستمارة
              </button>
            </div>

            <div className="space-y-4 p-5">
              <p className="text-xs font-semibold text-[#8a6a3b]">معلومات التقييم ثابتة من إدارة المدرسة، وما تنعدل من الاستمارة.</p>
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="للفترة من">
                  <input type="date" className={lockedClass} value={campaign.periodFrom} readOnly tabIndex={-1} />
                </Field>
                <Field label="إلى">
                  <input type="date" className={lockedClass} value={campaign.periodTo} readOnly tabIndex={-1} />
                </Field>
              </div>

              <Field label="سنة التقييم">
                <input className={lockedClass} value={campaign.evalYear} readOnly tabIndex={-1} />
              </Field>
              <Field label="المديرية العامة أو التشكيل الإداري">
                <input className={lockedClass} value={campaign.directorate} readOnly tabIndex={-1} />
              </Field>
              <Field label={formType === 'technical' ? 'القسم' : 'القسم / الشعبة'}>
                <input className={lockedClass} value={campaign.department} readOnly tabIndex={-1} />
              </Field>

              <div className="grid gap-3 sm:grid-cols-3">
                <Field label="الاسم الرباعي">
                  <input
                    className={inputClass}
                    value={personal.fullName}
                    onChange={(e) => setPersonal((p) => ({ ...p, fullName: e.target.value }))}
                    placeholder="الاسم الأول ثم الأب ثم الجد ثم اللقب"
                    required
                  />
                </Field>
                <Field label="ملاك / عقد">
                  <select
                    className={inputClass}
                    value={personal.employmentType}
                    onChange={(e) =>
                      setPersonal((p) => ({ ...p, employmentType: e.target.value as EmploymentType }))
                    }
                  >
                    <option value="ملاك">ملاك</option>
                    <option value="عقد">عقد</option>
                  </select>
                </Field>
                <Field label="العنوان الوظيفي">
                  <input
                    className={inputClass}
                    value={personal.jobTitle}
                    onChange={(e) => setPersonal((p) => ({ ...p, jobTitle: e.target.value }))}
                    required
                  />
                </Field>
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <Field label="تاريخ التعيين أو التعاقد">
                  <input
                    type="date"
                    className={inputClass}
                    value={personal.appointmentDate}
                    onChange={(e) => setPersonal((p) => ({ ...p, appointmentDate: e.target.value }))}
                    required
                  />
                </Field>
                <Field label="التحصيل الدراسي">
                  <select
                    className={inputClass}
                    value={personal.education}
                    onChange={(e) => setPersonal((p) => ({ ...p, education: e.target.value }))}
                    required
                  >
                    <option value="">اختر التحصيل</option>
                    {educationOptionsFor(formType).map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </Field>
                {formType !== 'technical' && (
                  <Field label="التخصص">
                    <input
                      className={inputClass}
                      value={personal.specialization}
                      onChange={(e) => setPersonal((p) => ({ ...p, specialization: e.target.value }))}
                      required
                    />
                  </Field>
                )}
              </div>

              {formType === 'higher' && (
                <Field label="اللقب العلمي">
                  <input
                    className={inputClass}
                    value={personal.academicTitle}
                    onChange={(e) => setPersonal((p) => ({ ...p, academicTitle: e.target.value }))}
                    placeholder="مثل: مدرس، أستاذ مساعد"
                    required
                  />
                </Field>
              )}

              {error && <p className="text-sm font-semibold text-[var(--color-danger)]">{error}</p>}

              <button
                type="submit"
                disabled={busy}
                className="w-full rounded-xl bg-[#8a6a3b] py-3 text-sm font-bold text-white disabled:opacity-60"
              >
                {busy ? 'جاري الحفظ...' : editingId ? 'حفظ التعديل' : 'إرسال المعلومات'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

function editKey(token: string) {
  return `staff-eval-edit-${token}`;
}

const inputClass =
  'mt-1 w-full rounded-xl border border-[#d7c7a6] bg-[#fbf7ef] px-3 py-2.5 text-sm outline-none focus:border-[#8a6a3b]';

const lockedClass =
  'mt-1 w-full cursor-default rounded-xl border border-[#d7c7a6] bg-[#efe8da] px-3 py-2.5 text-sm text-[#3d2f1f] outline-none';

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block text-sm font-semibold text-[#3d2f1f]">
      {label}
      {children}
    </label>
  );
}

function SuccessCard({
  data,
  canEdit,
  onEdit,
  onFresh,
}: {
  data: StaffEvalSubmission;
  canEdit: boolean;
  onEdit: () => void;
  onFresh: () => void;
}) {
  return (
    <div className="rounded-2xl border border-[#cbb892] bg-white p-6 text-center shadow-lg">
      <p className="font-display text-2xl font-bold text-[var(--color-ok)]">تم استلام معلوماتك</p>
      <p className="mt-2 text-sm text-[#5c4a32]">إذا صار غلط بالمعلومات، تكدر تعدلها من نفس الجهاز.</p>
      <div className="mt-5 rounded-xl bg-[#fbf7ef] p-4 text-right text-sm">
        <p>
          <strong>الاسم:</strong> {data.fullName}
        </p>
        <p className="mt-1">
          <strong>نوع الاستمارة:</strong> {formTypeLabel(data.formType)}
        </p>
        <p className="mt-1">
          <strong>العنوان الوظيفي:</strong> {data.jobTitle}
        </p>
        <p className="mt-1">
          <strong>القسم / الشعبة:</strong> {data.department}
        </p>
      </div>
      <div className="mt-4 flex flex-wrap justify-center gap-2">
        {canEdit && (
          <button
            type="button"
            onClick={onEdit}
            className="rounded-xl bg-[#8a6a3b] px-4 py-2.5 text-sm font-bold text-white"
          >
            تعديل المعلومات
          </button>
        )}
        <button
          type="button"
          onClick={onFresh}
          className="rounded-xl border border-[#d7c7a6] bg-white px-4 py-2.5 text-sm font-semibold text-[#3d2f1f]"
        >
          موظف آخر يعبّئ استمارة جديدة
        </button>
      </div>
    </div>
  );
}
