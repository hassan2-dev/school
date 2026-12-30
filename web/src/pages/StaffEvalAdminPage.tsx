import { useEffect, useMemo, useState, type FormEvent, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Btn, PageHeader, Panel } from '../components/ui';
import { useStore } from '../hooks/useStore';
import { scoreLabel } from '../lib/staffEvalScores';
import type { SchoolGender } from '../lib/schoolEvalExport';
import { educationOptionsFor, FORM_TYPE_OPTIONS, formTypeLabel } from '../types/staffEval';
import { staffEvalLink, staffEvalService } from '../services/staffEval';
import type { EmploymentType, EvalFormType, StaffEvalCampaign, StaffEvalSubmission } from '../types/staffEval';

const GENDER_KEY = 'school-eval-gender';
const DIRECTOR_KEY = 'school-eval-director';

function readStored(key: string, fallback = '') {
  try {
    return localStorage.getItem(key) || fallback;
  } catch {
    return fallback;
  }
}

function readGender(): SchoolGender {
  const value = readStored(GENDER_KEY, 'مختلط');
  if (value === 'بنين' || value === 'بنات' || value === 'مختلط') return value;
  return 'مختلط';
}

function yearLabel(evalYear?: string, academicYear?: string) {
  const source = (evalYear || academicYear || '').trim();
  const parts = source.split(/\s*[/\-]\s*/).filter(Boolean);
  if (parts.length >= 2) return `${parts[0]} - ${parts[1]}`;
  return source;
}

function todayYear() {
  return String(new Date().getFullYear());
}

export function StaffEvalAdminPage() {
  const { config } = useStore();
  const [campaigns, setCampaigns] = useState<StaffEvalCampaign[]>([]);
  const [selected, setSelected] = useState<string>('');
  const [submissions, setSubmissions] = useState<StaffEvalSubmission[]>([]);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const [schoolGender, setSchoolGender] = useState<SchoolGender>(readGender);
  const [directorName, setDirectorName] = useState(() => readStored(DIRECTOR_KEY));
  const [schoolYear, setSchoolYear] = useState('');
  const [exporting, setExporting] = useState(false);
  const [editing, setEditing] = useState<StaffEvalSubmission | null>(null);

  const [title, setTitle] = useState('تقييم الأداء الوظيفي');
  const [evalYear, setEvalYear] = useState(todayYear());
  const [periodFrom, setPeriodFrom] = useState('');
  const [periodTo, setPeriodTo] = useState('');
  const [directorate, setDirectorate] = useState(config.directorate || '');
  const [department, setDepartment] = useState(config.name || '');

  const current = useMemo(
    () => campaigns.find((c) => c.token === selected) || null,
    [campaigns, selected],
  );

  useEffect(() => {
    setSchoolYear(yearLabel(current?.evalYear, config.academicYear));
  }, [current?.evalYear, config.academicYear]);
  const link = current ? staffEvalLink(current.token) : '';

  async function refreshCampaigns(preferToken?: string) {
    setLoading(true);
    setError('');
    try {
      const list = await staffEvalService.listCampaigns();
      setCampaigns(list);
      const next = preferToken || selected || list[0]?.token || '';
      setSelected(next);
      if (next) {
        setSubmissions(await staffEvalService.listSubmissions(next));
      } else {
        setSubmissions([]);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر تحميل التقييم');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void refreshCampaigns();
  }, []);

  useEffect(() => {
    if (!selected) {
      setSubmissions([]);
      return;
    }
    void staffEvalService
      .listSubmissions(selected)
      .then(setSubmissions)
      .catch((err) => setError(err instanceof Error ? err.message : 'تعذر جلب الردود'));
  }, [selected]);

  async function onCreate(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError('');
    setMsg('');
    try {
      const created = await staffEvalService.createCampaign({
        title,
        evalYear,
        periodFrom,
        periodTo,
        directorate,
        department,
      });
      setMsg('تم إنشاء رابط التقييم. انسخه وأرسله للموظفين.');
      await refreshCampaigns(created.token);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر إنشاء الرابط');
    } finally {
      setBusy(false);
    }
  }

  async function copyLink() {
    if (!link) return;
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setMsg(link);
    }
  }

  async function toggleOpen() {
    if (!current) return;
    setBusy(true);
    try {
      await staffEvalService.setOpen(current.token, !current.open);
      await refreshCampaigns(current.token);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر تغيير حالة الرابط');
    } finally {
      setBusy(false);
    }
  }

  async function reshuffle(id: string) {
    try {
      await staffEvalService.regenerateScores(id);
      if (selected) setSubmissions(await staffEvalService.listSubmissions(selected));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر إعادة توليد الدرجات');
    }
  }

  async function saveEdit(e: FormEvent) {
    e.preventDefault();
    if (!editing) return;
    if (!editing.fullName.trim() || !editing.jobTitle.trim() || !editing.education.trim()) {
      setError('أكمل الاسم والعنوان الوظيفي والتحصيل');
      return;
    }
    if (editing.formType !== 'technical' && !editing.specialization.trim()) {
      setError('أكمل التخصص');
      return;
    }
    if (editing.formType === 'higher' && !editing.academicTitle.trim()) {
      setError('أكمل اللقب العلمي');
      return;
    }
    setBusy(true);
    setError('');
    try {
      await staffEvalService.updateSubmission(editing.id, {
        formType: editing.formType,
        fullName: editing.fullName,
        employmentType: editing.employmentType,
        jobTitle: editing.jobTitle,
        appointmentDate: editing.appointmentDate,
        education: editing.education,
        specialization: editing.specialization,
        academicTitle: editing.academicTitle,
      });
      setEditing(null);
      setMsg('تم تعديل معلومات الموظف.');
      if (selected) setSubmissions(await staffEvalService.listSubmissions(selected));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر تعديل المعلومات');
    } finally {
      setBusy(false);
    }
  }

  async function removeSubmission(id: string) {
    if (!confirm('حذف بيانات هذا الموظف؟')) return;
    try {
      await staffEvalService.deleteSubmission(id);
      if (selected) setSubmissions(await staffEvalService.listSubmissions(selected));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر الحذف');
    }
  }

  async function downloadSchoolFile() {
    setExporting(true);
    setError('');
    setMsg('');
    try {
      if (!directorName.trim()) throw new Error('اكتب اسم المدير قبل تنزيل الملف');
      localStorage.setItem(GENDER_KEY, schoolGender);
      localStorage.setItem(DIRECTOR_KEY, directorName.trim());
      const fresh = current ? await staffEvalService.listSubmissions(current.token) : submissions;
      if (current) setSubmissions(fresh);
      const { downloadSchoolEvalWorkbook } = await import('../lib/schoolEvalExport');
      const result = await downloadSchoolEvalWorkbook({
        campaign: current ? { ...current, evalYear: schoolYear } : null,
        submissions: fresh,
        schoolName: config.name || current?.department || '',
        schoolGender,
        directorName: directorName.trim(),
        directorate: current?.directorate || config.directorate || '',
        academicYear: schoolYear,
      });
      const parts = [
        `نزل ملف التقييم النهائي للمدرسة.`,
        `الموظفون والدرجات في ورقة المدرسين أو المعلمين: ${result.teachers.toLocaleString('ar-IQ')}`,
        `اسم المدير: ${directorName.trim()}`,
      ];
      if (!fresh.length) parts.push('ماكو ردود موظفين على الرابط الحالي');
      setMsg(parts.join(' · '));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر تنزيل التقييم النهائي');
    } finally {
      setExporting(false);
    }
  }

  async function removeCampaign() {
    if (!current) return;
    if (!confirm('حذف هذا الرابط وكل ردود الموظفين عليه؟')) return;
    setBusy(true);
    try {
      await staffEvalService.deleteCampaign(current.token);
      setSelected('');
      await refreshCampaigns();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر حذف الرابط');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="تقييم الموظفين"
        subtitle="الموظف يختار استمارته من الرابط ويعبّئ معلوماته، والنظام يضع درجات بحيث التقييم النهائي يطلع بين 75 و 80."
      />

      <Panel title="رابط جديد للموظفين">
        <form onSubmit={(e) => void onCreate(e)} className="grid gap-3 md:grid-cols-2">
          <Field label="عنوان الاستمارة">
            <input className={inputClass} value={title} onChange={(e) => setTitle(e.target.value)} />
          </Field>
          <Field label="سنة التقييم">
            <input className={inputClass} value={evalYear} onChange={(e) => setEvalYear(e.target.value)} required />
          </Field>
          <Field label="للفترة من">
            <input
              type="date"
              className={inputClass}
              value={periodFrom}
              onChange={(e) => setPeriodFrom(e.target.value)}
              required
            />
          </Field>
          <Field label="إلى">
            <input
              type="date"
              className={inputClass}
              value={periodTo}
              onChange={(e) => setPeriodTo(e.target.value)}
              required
            />
          </Field>
          <Field label="المديرية العامة أو التشكيل الإداري">
            <input
              className={inputClass}
              value={directorate}
              onChange={(e) => setDirectorate(e.target.value)}
              required
            />
          </Field>
          <Field label="القسم / الشعبة">
            <input
              className={inputClass}
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
              required
            />
          </Field>
          <div className="md:col-span-2">
            <Btn type="submit" disabled={busy}>
              {busy ? 'جاري الإنشاء...' : 'إنشاء الرابط'}
            </Btn>
          </div>
        </form>
      </Panel>

      {error && <p className="text-sm font-semibold text-[var(--color-danger)]">{error}</p>}
      {msg && <p className="text-sm font-semibold text-[var(--color-ok)]">{msg}</p>}

      <Panel title="التقييم النهائي للمدرسة">
        <p className="mb-3 text-sm text-[var(--color-slate)]/70">
          الملف ينفتح على ورقة المدرسين أو المعلمين، وفيها الموظفون ودرجاتهم التلقائية واسم المدير.
        </p>
        <div className="grid gap-3 md:grid-cols-3">
          <Field label="اسم المدرسة">
            <input className={inputClass} value={config.name || current?.department || ''} readOnly />
          </Field>
          <Field label="جنس المدرسة">
            <select
              className={inputClass}
              value={schoolGender}
              onChange={(e) => setSchoolGender(e.target.value as SchoolGender)}
            >
              <option value="بنين">بنين</option>
              <option value="بنات">بنات</option>
              <option value="مختلط">مختلط</option>
            </select>
          </Field>
          <Field label="اسم المدير">
            <input
              className={inputClass}
              value={directorName}
              onChange={(e) => setDirectorName(e.target.value)}
              placeholder="مطلوب، وينكتب أعلى ملف الإكسل"
            />
          </Field>
          <Field label="العام الدراسي في عنوان الملف">
            <input
              className={inputClass}
              value={schoolYear}
              onChange={(e) => setSchoolYear(e.target.value)}
              placeholder="2025 - 2026"
            />
          </Field>
        </div>
        <div className="mt-4">
          <Btn onClick={() => void downloadSchoolFile()} disabled={exporting || loading}>
            {exporting ? 'جاري تجهيز الملف...' : 'تنزيل التقييم النهائي للمدرسة'}
          </Btn>
        </div>
      </Panel>

      <Panel title="الروابط الحالية">
        {loading ? (
          <p className="text-sm text-[var(--color-slate)]/70">جاري التحميل...</p>
        ) : campaigns.length === 0 ? (
          <p className="text-sm text-[var(--color-slate)]/70">لا يوجد رابط بعد. أنشئ رابطاً من الأعلى.</p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {campaigns.map((c) => (
              <button
                key={c.token}
                type="button"
                onClick={() => setSelected(c.token)}
                className={`rounded-xl border px-3 py-2 text-sm ${
                  selected === c.token
                    ? 'border-[var(--color-teal)] bg-[var(--color-mint)]'
                    : 'border-[var(--color-line)] bg-white'
                }`}
              >
                {c.title} · {c.evalYear} {c.open ? '' : '· مغلق'}
              </button>
            ))}
          </div>
        )}
      </Panel>

      {current && (
        <>
          <Panel
            title="رابط الموظف"
            actions={
              <div className="flex flex-wrap gap-2">
                <Btn onClick={() => void copyLink()}>{copied ? 'تم النسخ' : 'نسخ الرابط'}</Btn>
                <a
                  href={`https://wa.me/?text=${encodeURIComponent(`الرجاء تعبئة معلومات تقييم الأداء الوظيفي عبر هذا الرابط:\n${link}`)}`}
                  target="_blank"
                  rel="noreferrer"
                  className="rounded-xl border border-[var(--color-line)] bg-white px-4 py-2.5 text-sm font-semibold"
                >
                  إرسال واتساب
                </a>
                <Btn variant="ghost" onClick={() => void toggleOpen()} disabled={busy}>
                  {current.open ? 'إغلاق الرابط' : 'فتح الرابط'}
                </Btn>
                <Btn variant="warn" onClick={() => void removeCampaign()} disabled={busy}>
                  حذف الرابط
                </Btn>
              </div>
            }
          >
            <p className="break-all rounded-xl bg-[var(--color-paper)] px-3 py-3 text-sm font-semibold text-[var(--color-teal-deep)]">
              {link}
            </p>
            <p className="mt-2 text-xs text-[var(--color-slate)]/60">
              الموظف يفتح الرابط، يختار استمارته: إداري أو شهادة عليا أو فني، وبعدها يعبّئ معلوماته.
            </p>
          </Panel>

          {editing && (
            <Panel title={`تعديل معلومات ${editing.fullName}`}>
              <form onSubmit={(e) => void saveEdit(e)} className="grid gap-3 md:grid-cols-2">
                <Field label="الاستمارة">
                  <select
                    className={inputClass}
                    value={editing.formType}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        formType: e.target.value as EvalFormType,
                        education: '',
                        academicTitle: e.target.value === 'higher' ? editing.academicTitle : '',
                        specialization: e.target.value === 'technical' ? '' : editing.specialization,
                      })
                    }
                  >
                    {FORM_TYPE_OPTIONS.map((option) => (
                      <option key={option.id} value={option.id}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field label="الاسم الرباعي">
                  <input
                    className={inputClass}
                    value={editing.fullName}
                    onChange={(e) => setEditing({ ...editing, fullName: e.target.value })}
                  />
                </Field>
                <Field label="ملاك / عقد">
                  <select
                    className={inputClass}
                    value={editing.employmentType}
                    onChange={(e) => setEditing({ ...editing, employmentType: e.target.value as EmploymentType })}
                  >
                    <option value="ملاك">ملاك</option>
                    <option value="عقد">عقد</option>
                  </select>
                </Field>
                <Field label="العنوان الوظيفي">
                  <input
                    className={inputClass}
                    value={editing.jobTitle}
                    onChange={(e) => setEditing({ ...editing, jobTitle: e.target.value })}
                  />
                </Field>
                <Field label="تاريخ التعيين أو التعاقد">
                  <input
                    type="date"
                    className={inputClass}
                    value={editing.appointmentDate}
                    onChange={(e) => setEditing({ ...editing, appointmentDate: e.target.value })}
                  />
                </Field>
                <Field label="التحصيل الدراسي">
                  <select
                    className={inputClass}
                    value={editing.education}
                    onChange={(e) => setEditing({ ...editing, education: e.target.value })}
                  >
                    <option value="">اختر التحصيل</option>
                    {educationOptionsFor(editing.formType).map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </Field>
                {editing.formType !== 'technical' && (
                  <Field label="التخصص">
                    <input
                      className={inputClass}
                      value={editing.specialization}
                      onChange={(e) => setEditing({ ...editing, specialization: e.target.value })}
                    />
                  </Field>
                )}
                {editing.formType === 'higher' && (
                  <Field label="اللقب العلمي">
                    <input
                      className={inputClass}
                      value={editing.academicTitle}
                      onChange={(e) => setEditing({ ...editing, academicTitle: e.target.value })}
                    />
                  </Field>
                )}
                <div className="flex flex-wrap gap-2 md:col-span-2">
                  <Btn type="submit" disabled={busy}>
                    {busy ? 'جاري الحفظ...' : 'حفظ التعديل'}
                  </Btn>
                  <Btn variant="ghost" onClick={() => setEditing(null)}>
                    إلغاء
                  </Btn>
                </div>
              </form>
            </Panel>
          )}

          <Panel title={`الردود (${submissions.length.toLocaleString('ar-IQ')})`}>
            {submissions.length === 0 ? (
              <p className="text-sm text-[var(--color-slate)]/70">ماكو موظف عبّى الاستمارة بعد.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[960px] text-sm">
                  <thead>
                    <tr className="border-b border-[var(--color-line)] text-right">
                      <th className="px-2 py-2">الاسم الرباعي</th>
                      <th className="px-2 py-2">الاستمارة</th>
                      <th className="px-2 py-2">ملاك / عقد</th>
                      <th className="px-2 py-2">العنوان الوظيفي</th>
                      <th className="px-2 py-2">التحصيل</th>
                      <th className="px-2 py-2">التخصص</th>
                      <th className="px-2 py-2">الدرجة النهائية</th>
                      <th className="px-2 py-2">الطباعة</th>
                      <th className="px-2 py-2"></th>
                    </tr>
                  </thead>
                  <tbody>
                    {submissions.map((s) => (
                      <tr key={s.id} className="border-b border-[var(--color-line)]/70">
                        <td className="px-2 py-2 font-semibold">{s.fullName}</td>
                        <td className="px-2 py-2">{formTypeLabel(s.formType)}</td>
                        <td className="px-2 py-2">{s.employmentType}</td>
                        <td className="px-2 py-2">{s.jobTitle}</td>
                        <td className="px-2 py-2">{s.education}</td>
                        <td className="px-2 py-2">{s.specialization}</td>
                        <td className="px-2 py-2 font-bold text-[var(--color-teal-deep)]">
                          {typeof s.finalScore === 'number'
                            ? `${s.finalScore.toLocaleString('ar-IQ')} · ${scoreLabel(s.finalScore)}`
                            : '—'}
                        </td>
                        <td className="px-2 py-2 font-semibold">
                          {s.printedAt ? 'تم طباعه' : '—'}
                        </td>
                        <td className="px-2 py-2">
                          <div className="flex flex-wrap gap-2">
                            <button
                              type="button"
                              className="font-semibold text-[var(--color-teal-deep)]"
                              onClick={() => {
                                setEditing(s);
                                setError('');
                                setMsg('');
                              }}
                            >
                              تعديل
                            </button>
                            <Link
                              to={`/staff-eval/print/${s.id}`}
                              className="font-semibold text-[var(--color-teal)]"
                            >
                              الاستمارة
                            </Link>
                            <button
                              type="button"
                              className="text-[var(--color-teal-deep)]"
                              onClick={() => void reshuffle(s.id)}
                            >
                              درجات جديدة
                            </button>
                            <button
                              type="button"
                              className="text-[var(--color-danger)]"
                              onClick={() => void removeSubmission(s.id)}
                            >
                              حذف
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Panel>
        </>
      )}
    </div>
  );
}

const inputClass =
  'mt-1 w-full rounded-xl border border-[var(--color-line)] px-3 py-2 text-sm outline-none focus:border-[var(--color-teal)]';

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block text-sm">
      {label}
      {children}
    </label>
  );
}
