import ExcelJS from 'exceljs';
import { formTemplate, sectionTotals } from './staffEvalScores';
import type { StaffEvalCampaign, StaffEvalSubmission } from '../types/staffEval';

export type SchoolGender = 'بنين' | 'بنات' | 'مختلط';

export interface SchoolEvalExportInput {
  campaign?: StaffEvalCampaign | null;
  submissions: StaffEvalSubmission[];
  schoolName: string;
  schoolGender: SchoolGender;
  directorName: string;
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

function roleOf(jobTitle: string): 'teacher' | 'counselor' | 'other' {
  const title = jobTitle.replace(/\s+/g, ' ').trim();
  if (/(^|[\s/])مرشد/.test(title)) return 'counselor';
  if (/(^|[\s/])(معلم|معلمة|مدرس|مدرسة)([\s/]|$)/.test(title)) return 'teacher';
  return 'other';
}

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

function sectionScoreMap(submission: StaffEvalSubmission): Record<string, number> {
  const sections = formTemplate(submission.formType).sections;
  const totals = sectionTotals(submission.scores ?? [], submission.formType);
  return Object.fromEntries(sections.map((section, idx) => [section.id, totals[idx]?.score ?? 0]));
}

function otherScores(submission: StaffEvalSubmission): {
  adminTechnical: number;
  scientific: number;
  relations: number;
  finalScore: number;
} | null {
  if (!submission.scores?.length || typeof submission.finalScore !== 'number') return null;
  const scores = sectionScoreMap(submission);
  if (submission.formType === 'technical') {
    return {
      adminTechnical: (scores.professional ?? 0) + (scores.technical ?? 0),
      scientific: 0,
      relations: scores.relations ?? 0,
      finalScore: submission.finalScore,
    };
  }
  return {
    adminTechnical: (scores.professional ?? 0) + (scores.behavior ?? 0) + (scores['e-admin'] ?? 0),
    scientific: scores.activities ?? 0,
    relations: scores.relations ?? 0,
    finalScore: submission.finalScore,
  };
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
    if (!cellHasFormula(others.getCell(`N${row}`))) others.getCell(`N${row}`).value = null;
  }

  const groups = {
    teacher: [] as StaffEvalSubmission[],
    counselor: [] as StaffEvalSubmission[],
    other: [] as StaffEvalSubmission[],
  };
  for (const submission of input.submissions) groups[roleOf(submission.jobTitle)].push(submission);
  groups.teacher.sort(byName);
  groups.counselor.sort(byName);
  groups.other.sort(byName);

  const capacity = TEACHER_LAST - TEACHER_FIRST + 1;
  if (groups.teacher.length > capacity || groups.counselor.length > capacity || groups.other.length > capacity) {
    throw new Error('عدد الموظفين أكبر من صفوف قالب التقييم النهائي');
  }

  groups.teacher.forEach((submission, idx) => {
    fillTeacherLike(teachers, TEACHER_FIRST + idx, submission, input, 'BH');
  });
  groups.counselor.forEach((submission, idx) => {
    fillTeacherLike(counselors, TEACHER_FIRST + idx, submission, input, 'BI');
  });
  groups.other.forEach((submission, idx) => {
    const row = OTHER_FIRST + idx;
    setValue(others, `B${row}`, input.schoolName);
    setValue(others, `C${row}`, input.schoolGender);
    setValue(others, `D${row}`, submission.fullName);
    setValue(others, `E${row}`, submission.jobTitle);
    setValue(others, `F${row}`, formatDate(submission.appointmentDate));
    setValue(others, `G${row}`, submission.education);
    setValue(others, `H${row}`, submission.specialization);
    const scores = otherScores(submission);
    if (!scores) return;
    setValue(others, `I${row}`, scores.adminTechnical);
    setValue(others, `J${row}`, scores.scientific);
    setValue(others, `K${row}`, scores.relations);
    setValue(others, `L${row}`, 0);
    setValue(others, `M${row}`, 0);
    const totalCell = others.getCell(`N${row}`);
    if (!cellHasFormula(totalCell)) {
      totalCell.value = {
        formula: `SUM(I${row}:L${row})-M${row}`,
        result: scores.finalScore,
      };
    }
  });

  const raw = await workbook.xlsx.writeBuffer();
  const bytes = raw instanceof ArrayBuffer ? raw : new Uint8Array(raw as ArrayBuffer);
  const buffer = bytes instanceof ArrayBuffer ? bytes : bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
  const school = input.schoolName.replace(/[\\/:*?"<>|]/g, ' ').trim() || 'المدرسة';
  return {
    buffer,
    fileName: `تقييم-نهائي-${school}${yearLabel ? `-${yearLabel}` : ''}.xlsx`,
    teachers: groups.teacher.length,
    counselors: groups.counselor.length,
    others: groups.other.length,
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
