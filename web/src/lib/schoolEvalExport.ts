import ExcelJS from 'exceljs';
import type { StaffEvalCampaign, StaffEvalSubmission } from '../types/staffEval';

export type SchoolGender = 'بنين' | 'بنات' | 'مختلط';

export interface SchoolEvalExportInput {
  campaign?: StaffEvalCampaign | null;
  submissions: StaffEvalSubmission[];
  schoolName: string;
  schoolGender: SchoolGender;
  directorName: string;
  directorate?: string;
  academicYear?: string;
}

export interface SchoolEvalExportResult {
  buffer: ArrayBuffer;
  fileName: string;
  teachers: number;
  counselors: number;
  others: number;
  yearLabel: string;
}

const TEMPLATE_URL = '/templates/school-eval.xlsx';
const TEACHER_FIRST = 5;
const TEACHER_LAST = 104;
const OTHER_FIRST = 8;
const OTHER_LAST = 107;

const TEACHER_SECTIONS = [
  { cols: ['K', 'L', 'M', 'N', 'O'], min: 1, max: 4, floor: 16 },
  { cols: ['Q', 'R', 'S', 'T', 'U', 'V', 'W'], min: 1, max: 4, floor: 22 },
  { cols: ['Y', 'Z', 'AA', 'AB', 'AC', 'AD'], min: 1, max: 4, floor: 19 },
  { cols: ['AF', 'AG', 'AH', 'AI'], min: 1, max: 4, floor: 13 },
  { cols: ['AK', 'AL', 'AM', 'AN', 'AO', 'AP'], min: 0, max: 2, floor: 6 },
] as const;

function formatDate(value: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return value;
  return `${match[3]}/${match[2]}/${match[1]}`;
}

export function schoolEvalYearLabel(evalYear?: string, academicYear?: string): string {
  const source = (evalYear || academicYear || '').trim();
  const parts = source.split(/\s*[/\-]\s*/).filter(Boolean);
  if (parts.length >= 2) return `${parts[0]} - ${parts[1]}`;
  return source;
}

function cellHasFormula(cell: ExcelJS.Cell): boolean {
  if (cell.formula) return true;
  const value = cell.value;
  return Boolean(value && typeof value === 'object' && ('formula' in value || 'sharedFormula' in value));
}

function setValue(sheet: ExcelJS.Worksheet, addr: string, value: string | number) {
  const cell = sheet.getCell(addr);
  if (cellHasFormula(cell)) return;
  cell.value = value === '' ? null : value;
}

function clearValue(sheet: ExcelJS.Worksheet, addr: string) {
  const cell = sheet.getCell(addr);
  if (cellHasFormula(cell)) return;
  cell.value = null;
}

function replaceTitleYear(sheet: ExcelJS.Worksheet, yearLabel: string) {
  if (!yearLabel) return;
  const current = String(sheet.getCell('B1').value ?? '');
  if (!current) return;
  sheet.getCell('B1').value = current.replace(/\([^)]*\)/, `(${yearLabel})`);
}

function hashSeed(text: string): number {
  let hash = 2166136261;
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function mulberry32(seed: number) {
  let state = seed || 1;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

/** درجات ورقة المدرسين، ومجموعها يساوي الدرجة التلقائية المحفوظة للموظف */
export function teacherSheetScores(submission: StaffEvalSubmission): Record<string, number> | null {
  if (!submission.scores?.length || typeof submission.finalScore !== 'number') return null;
  const target = Math.max(0, Math.min(100, Math.round(submission.finalScore)));
  const rand = mulberry32(
    hashSeed(`${submission.id}|${submission.finalScore}|${submission.scores.join(',')}`),
  );
  const scores: number[][] = TEACHER_SECTIONS.map((section) => section.cols.map(() => section.min));
  const sectionSum = (idx: number) => scores[idx].reduce((sum, value) => sum + value, 0);
  const total = () => scores.reduce((sum, section) => sum + section.reduce((inner, value) => inner + value, 0), 0);

  const bump = (sectionIndex: number) => {
    const section = TEACHER_SECTIONS[sectionIndex];
    const open = scores[sectionIndex]
      .map((value, idx) => (value < section.max ? idx : -1))
      .filter((idx) => idx >= 0);
    if (!open.length) return false;
    scores[sectionIndex][open[Math.floor(rand() * open.length)]] += 1;
    return true;
  };

  for (let sectionIndex = 0; sectionIndex < TEACHER_SECTIONS.length; sectionIndex++) {
    let guard = 0;
    while (
      sectionSum(sectionIndex) < TEACHER_SECTIONS[sectionIndex].floor &&
      total() < target &&
      guard < 80
    ) {
      guard += 1;
      if (!bump(sectionIndex)) break;
    }
  }

  let guard = 0;
  while (total() < target && guard < 400) {
    guard += 1;
    const open = TEACHER_SECTIONS.map((_, idx) => idx).filter((idx) =>
      scores[idx].some((value) => value < TEACHER_SECTIONS[idx].max),
    );
    if (!open.length) break;
    bump(open[Math.floor(rand() * open.length)]);
  }

  return Object.fromEntries(
    TEACHER_SECTIONS.flatMap((section, sectionIndex) =>
      section.cols.map((col, itemIndex) => [col, scores[sectionIndex][itemIndex]]),
    ),
  );
}

function clearTeacherLike(sheet: ExcelJS.Worksheet, row: number, directorCols: string[]) {
  for (const col of [
    'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J',
    'K', 'L', 'M', 'N', 'O',
    'Q', 'R', 'S', 'T', 'U', 'V', 'W',
    'Y', 'Z', 'AA', 'AB', 'AC', 'AD',
    'AF', 'AG', 'AH', 'AI',
    'AK', 'AL', 'AM', 'AN', 'AO', 'AP',
    'AR', 'AT', 'AV', 'AX', 'AZ', 'BB',
    'BF',
    ...directorCols,
  ]) {
    clearValue(sheet, `${col}${row}`);
  }
}

function fillTeacherLike(
  sheet: ExcelJS.Worksheet,
  row: number,
  submission: StaffEvalSubmission,
  input: SchoolEvalExportInput,
  directorCol: 'BH' | 'BI',
) {
  setValue(sheet, `B${row}`, input.schoolName);
  setValue(sheet, `C${row}`, 'ابتدائية');
  setValue(sheet, `D${row}`, input.schoolGender);
  setValue(sheet, `E${row}`, submission.fullName);
  setValue(sheet, `F${row}`, submission.jobTitle);
  setValue(sheet, `G${row}`, formatDate(submission.appointmentDate));
  setValue(sheet, `H${row}`, submission.education);
  setValue(sheet, `I${row}`, submission.specialization);
  setValue(sheet, `J${row}`, submission.academicTitle);
  const scores = teacherSheetScores(submission);
  if (scores) {
    for (const [col, value] of Object.entries(scores)) setValue(sheet, `${col}${row}`, value);
  }
  setValue(sheet, `AR${row}`, 0);
  setValue(sheet, `AT${row}`, 0);
  setValue(sheet, `AV${row}`, 0);
  setValue(sheet, `AX${row}`, 0);
  setValue(sheet, `AZ${row}`, 0);
  setValue(sheet, `BB${row}`, 0);
  setValue(sheet, `BF${row}`, 0);
  if (input.directorName) setValue(sheet, `${directorCol}${row}`, input.directorName);
}

function byName(a: StaffEvalSubmission, b: StaffEvalSubmission) {
  return a.fullName.localeCompare(b.fullName, 'ar');
}

export async function fillSchoolEvalWorkbook(
  template: ArrayBuffer,
  input: SchoolEvalExportInput,
): Promise<SchoolEvalExportResult> {
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load(template);

  const teachers = workbook.getWorksheet('المدرسون أو المعلمون');
  const counselors = workbook.getWorksheet('المرشدون التربويون');
  const others = workbook.getWorksheet('الفئات الاخرى');
  if (!teachers || !counselors || !others) throw new Error('قالب التقييم النهائي ناقص الأوراق');

  const yearLabel = schoolEvalYearLabel(input.campaign?.evalYear, input.academicYear);
  replaceTitleYear(teachers, yearLabel);
  replaceTitleYear(counselors, yearLabel);

  for (let row = TEACHER_FIRST; row <= TEACHER_LAST; row++) {
    clearTeacherLike(teachers, row, ['BH']);
    clearTeacherLike(counselors, row, ['BH', 'BI']);
  }
  for (let row = OTHER_FIRST; row <= OTHER_LAST; row++) {
    for (const col of ['B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K', 'L', 'M']) {
      clearValue(others, `${col}${row}`);
    }
  }

  const rows = [...input.submissions].sort(byName);
  const capacity = TEACHER_LAST - TEACHER_FIRST + 1;
  if (rows.length > capacity) {
    throw new Error('عدد الموظفين أكبر من صفوف ورقة المدرسين');
  }

  rows.forEach((submission, idx) => {
    fillTeacherLike(teachers, TEACHER_FIRST + idx, submission, input, 'BH');
  });

  const teacherIndex = workbook.worksheets.findIndex((sheet) => sheet.name === 'المدرسون أو المعلمون');
  const currentView = workbook.views[0];
  workbook.views = [
    {
      x: currentView?.x ?? 0,
      y: currentView?.y ?? 0,
      width: currentView?.width ?? 20000,
      height: currentView?.height ?? 12000,
      firstSheet: teacherIndex >= 0 ? teacherIndex : 0,
      activeTab: teacherIndex >= 0 ? teacherIndex : 0,
      visibility: 'visible',
    },
  ];
  teachers.views = [{ ...(teachers.views[0] || { state: 'normal' }), activeCell: 'E5', state: 'normal' }];

  const raw = await workbook.xlsx.writeBuffer();
  const bytes = raw instanceof ArrayBuffer ? raw : new Uint8Array(raw as ArrayBuffer);
  const buffer = bytes instanceof ArrayBuffer ? bytes : bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
  const school = input.schoolName.replace(/[\\/:*?"<>|]/g, ' ').trim() || 'المدرسة';
  return {
    buffer,
    fileName: `تقييم-نهائي-${school}${yearLabel ? `-${yearLabel}` : ''}.xlsx`,
    teachers: rows.length,
    counselors: 0,
    others: 0,
    yearLabel,
  };
}

export async function downloadSchoolEvalWorkbook(input: SchoolEvalExportInput): Promise<SchoolEvalExportResult> {
  const response = await fetch(TEMPLATE_URL);
  if (!response.ok) throw new Error('تعذر فتح قالب التقييم النهائي للمدرسة');
  const result = await fillSchoolEvalWorkbook(await response.arrayBuffer(), input);
  const blob = new Blob([result.buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = result.fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
  return result;
}
