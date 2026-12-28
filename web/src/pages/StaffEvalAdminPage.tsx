import { useEffect, useMemo, useState, type FormEvent, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Btn, PageHeader, Panel } from '../components/ui';
import { useStore } from '../hooks/useStore';
import { scoreLabel } from '../lib/staffEvalScores';
import { formTypeLabel } from '../types/staffEval';
import { staffEvalLink, staffEvalService } from '../services/staffEval';
import type { StaffEvalCampaign, StaffEvalSubmission } from '../types/staffEval';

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

  async function removeSubmission(id: string) {
    if (!confirm('حذف بيانات هذا الموظف؟')) return;
    try {
      await staffEvalService.deleteSubmission(id);
      if (selected) setSubmissions(await staffEvalService.listSubmissions(selected));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر الحذف');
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
        subtitle="الموظف يعبّئ معلوماته من الرابط، والنظام يضع درجات عشوائية بحيث التقييم النهائي يطلع بين 75 و 80."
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

          <Panel title={`الردود (${submissions.length.toLocaleString('ar-IQ')})`}>
            {submissions.length === 0 ? (
              <p className="text-sm text-[var(--color-slate)]/70">ماكو موظف عبّى الاستمارة بعد.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[860px] text-sm">
                  <thead>
                    <tr className="border-b border-[var(--color-line)] text-right">
                      <th className="px-2 py-2">الاسم الرباعي</th>
                      <th className="px-2 py-2">الاستمارة</th>
                      <th className="px-2 py-2">ملاك / عقد</th>
                      <th className="px-2 py-2">العنوان الوظيفي</th>
                      <th className="px-2 py-2">التحصيل</th>
                      <th className="px-2 py-2">التخصص</th>
                      <th className="px-2 py-2">الدرجة النهائية</th>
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
                        <td className="px-2 py-2">
                          <div className="flex flex-wrap gap-2">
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
