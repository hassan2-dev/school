import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { jsPDF } from 'jspdf';
import { formTemplate, scoreInWords, sectionTotals } from '../lib/staffEvalScores';
import { staffEvalService } from '../services/staffEval';
import type { StaffEvalSubmission } from '../types/staffEval';

const PAGE_W = 1428;
const PAGE_H = 2020;

interface Fill {
  page: number;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  text: string;
  small?: boolean;
}

function ar(value: number | string) {
  return String(value).replace(/\d/g, (digit) => '٠١٢٣٤٥٦٧٨٩'[Number(digit)]);
}

function formatDate(value: string) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return value;
  return ar(`${match[3]}/${match[2]}/${match[1]}`);
}

function boxStyle(fill: Fill) {
  return {
    left: `${(fill.x1 / PAGE_W) * 100}%`,
    top: `${(fill.y1 / PAGE_H) * 100}%`,
    width: `${((fill.x2 - fill.x1) / PAGE_W) * 100}%`,
    height: `${((fill.y2 - fill.y1) / PAGE_H) * 100}%`,
  };
}

function buildFills(data: StaffEvalSubmission): Fill[] {
  if (data.formType === 'higher') return buildHigherFills(data);
  if (data.formType === 'technical') return buildTechnicalFills(data);
  return buildAdminFills(data);
}

function scoreFills(
  data: StaffEvalSubmission,
  sectionRows: { page: number; x1: number; x2: number; rows: [number, number][] }[],
): Fill[] {
  const scores = data.scores ?? [];
  const totals = sectionTotals(scores, data.formType);
  const sections = formTemplate(data.formType).sections;
  const fills: Fill[] = [];
  let cursor = 0;
  sections.forEach((section, sectionIndex) => {
    const layout = sectionRows[sectionIndex];
    section.items.forEach((_, itemIndex) => {
      const [y1, y2] = layout.rows[itemIndex];
      fills.push({
        page: layout.page,
        x1: layout.x1,
        y1,
        x2: layout.x2,
        y2,
        text: ar(scores[cursor] ?? 0),
      });
      cursor += 1;
    });
    const [y1, y2] = layout.rows[section.items.length];
    fills.push({
      page: layout.page,
      x1: layout.x1,
      y1,
      x2: layout.x2,
      y2,
      text: ar(totals[sectionIndex]?.score ?? 0),
    });
  });
  return fills;
}

function resultFills(
  data: StaffEvalSubmission,
  page: number,
  rows: [number, number][],
  words: [number, number],
  nums: [number, number],
): Fill[] {
  const totals = sectionTotals(data.scores ?? [], data.formType);
  const finalScore = data.finalScore ?? totals.reduce((sum, row) => sum + row.score, 0);
  const values = [...totals.map((row) => row.score), 0, 0, finalScore];
  return values.flatMap((value, idx) => {
    const [y1, y2] = rows[idx];
    return [
      { page, x1: words[0], y1, x2: words[1], y2, text: scoreInWords(value), small: true },
      { page, x1: nums[0], y1, x2: nums[1], y2, text: ar(value) },
    ];
  });
}

function penaltyFills(page: number, rows: [number, number][], deducted: [number, number], count: [number, number]): Fill[] {
  return rows.flatMap(([y1, y2]) => [
    { page, x1: deducted[0], y1, x2: deducted[1], y2, text: ar(0) },
    { page, x1: count[0], y1, x2: count[1], y2, text: ar(0) },
  ]);
}

function buildAdminFills(data: StaffEvalSubmission): Fill[] {
  const totals = sectionTotals(data.scores ?? [], 'admin');
  const finalScore = data.finalScore ?? totals.reduce((sum, row) => sum + row.score, 0);
  const fills: Fill[] = [
    { page: 1, x1: 620, y1: 452, x2: 890, y2: 496, text: formatDate(data.periodFrom) },
    { page: 1, x1: 300, y1: 452, x2: 520, y2: 496, text: formatDate(data.periodTo) },
    { page: 1, x1: 176, y1: 508, x2: 830, y2: 544, text: ar(data.evalYear), small: true },
    { page: 1, x1: 176, y1: 548, x2: 830, y2: 610, text: data.directorate, small: true },
    { page: 1, x1: 176, y1: 616, x2: 830, y2: 658, text: data.department, small: true },
    { page: 1, x1: 898, y1: 716, x2: 1270, y2: 760, text: data.fullName, small: true },
    { page: 1, x1: 552, y1: 716, x2: 882, y2: 760, text: data.employmentType },
    { page: 1, x1: 204, y1: 716, x2: 536, y2: 760, text: data.jobTitle, small: true },
    { page: 1, x1: 898, y1: 812, x2: 1270, y2: 852, text: formatDate(data.appointmentDate), small: true },
    { page: 1, x1: 552, y1: 812, x2: 882, y2: 852, text: data.education, small: true },
    { page: 1, x1: 204, y1: 812, x2: 536, y2: 852, text: data.specialization, small: true },
  ];

  const sectionRows: { page: 1 | 2; x1: number; x2: number; rows: [number, number][] }[] = [
    {
      page: 1,
      x1: 156,
      x2: 276,
      rows: [
        [1058, 1093],
        [1097, 1133],
        [1137, 1172],
        [1176, 1211],
        [1215, 1250],
        [1254, 1285],
        [1289, 1319],
        [1323, 1352],
      ],
    },
    {
      page: 1,
      x1: 156,
      x2: 276,
      rows: [
        [1580, 1615],
        [1619, 1654],
        [1658, 1694],
        [1698, 1733],
        [1737, 1772],
        [1776, 1811],
        [1815, 1846],
        [1850, 1880],
      ],
    },
    {
      page: 2,
      x1: 168,
      x2: 288,
      rows: [
        [384, 421],
        [425, 460],
        [464, 503],
        [507, 551],
        [555, 585],
      ],
    },
    {
      page: 2,
      x1: 156,
      x2: 282,
      rows: [
        [854, 890],
        [894, 940],
        [944, 1027],
        [1031, 1066],
        [1070, 1100],
      ],
    },
    {
      page: 2,
      x1: 156,
      x2: 282,
      rows: [
        [1393, 1457],
        [1461, 1497],
        [1501, 1537],
        [1541, 1637],
        [1641, 1671],
      ],
    },
  ];

  fills.push(...scoreFills(data, sectionRows));

  fills.push(
    { page: 3, x1: 108, y1: 336, x2: 358, y2: 366, text: 'صفر' },
    { page: 3, x1: 362, y1: 336, x2: 494, y2: 366, text: ar(0) },
  );

  const penaltyRows: [number, number][] = [
    [613, 643],
    [647, 678],
    [682, 712],
    [716, 746],
    [750, 781],
    [785, 815],
    [819, 849],
  ];
  for (const [y1, y2] of penaltyRows) {
    fills.push(
      { page: 3, x1: 114, y1, x2: 398, y2, text: ar(0) },
      { page: 3, x1: 402, y1, x2: 568, y2, text: ar(0) },
    );
  }

  const resultRows: [number, number][] = [
    [1018, 1054],
    [1058, 1094],
    [1098, 1134],
    [1138, 1174],
    [1178, 1214],
    [1218, 1253],
    [1257, 1293],
    [1297, 1333],
    [1337, 1387],
  ];
  const resultValues = [
    ...totals.map((row) => row.score),
    0,
    0,
    finalScore,
  ];
  resultValues.forEach((value, idx) => {
    const [y1, y2] = resultRows[idx];
    fills.push(
      { page: 3, x1: 114, y1, x2: 398, y2, text: scoreInWords(value), small: true },
      { page: 3, x1: 402, y1, x2: 568, y2, text: ar(value) },
    );
  });

  return fills;
}

function buildHigherFills(data: StaffEvalSubmission): Fill[] {
  const education = [data.education, data.specialization].filter(Boolean).join(' / ');
  const fills: Fill[] = [
    { page: 1, x1: 680, y1: 448, x2: 860, y2: 486, text: formatDate(data.periodFrom) },
    { page: 1, x1: 420, y1: 448, x2: 600, y2: 486, text: formatDate(data.periodTo) },
    { page: 1, x1: 180, y1: 500, x2: 828, y2: 530, text: ar(data.evalYear), small: true },
    { page: 1, x1: 180, y1: 536, x2: 828, y2: 592, text: data.directorate, small: true },
    { page: 1, x1: 180, y1: 600, x2: 828, y2: 640, text: data.department, small: true },
    { page: 1, x1: 900, y1: 700, x2: 1300, y2: 740, text: data.fullName, small: true },
    { page: 1, x1: 544, y1: 700, x2: 876, y2: 740, text: data.employmentType },
    { page: 1, x1: 206, y1: 700, x2: 520, y2: 740, text: data.jobTitle, small: true },
    { page: 1, x1: 900, y1: 794, x2: 1300, y2: 834, text: formatDate(data.appointmentDate), small: true },
    { page: 1, x1: 544, y1: 794, x2: 876, y2: 834, text: education, small: true },
    { page: 1, x1: 206, y1: 794, x2: 520, y2: 834, text: data.academicTitle, small: true },
  ];

  fills.push(
    ...scoreFills(data, [
      {
        page: 1,
        x1: 158,
        x2: 274,
        rows: [
          [1040, 1073],
          [1079, 1113],
          [1119, 1152],
          [1158, 1192],
          [1198, 1231],
          [1237, 1265],
          [1271, 1299],
          [1305, 1334],
          [1340, 1368],
        ],
      },
      {
        page: 1,
        x1: 158,
        x2: 274,
        rows: [
          [1596, 1630],
          [1636, 1669],
          [1675, 1708],
          [1714, 1748],
          [1754, 1787],
          [1793, 1826],
          [1832, 1860],
          [1866, 1895],
        ],
      },
      {
        page: 2,
        x1: 170,
        x2: 286,
        rows: [
          [386, 419],
          [425, 458],
          [464, 501],
          [507, 549],
          [555, 598],
          [604, 632],
        ],
      },
      {
        page: 2,
        x1: 158,
        x2: 280,
        rows: [
          [904, 936],
          [943, 987],
          [993, 1074],
          [1080, 1113],
          [1119, 1147],
        ],
      },
      {
        page: 2,
        x1: 158,
        x2: 280,
        rows: [
          [1442, 1504],
          [1510, 1544],
          [1550, 1584],
          [1590, 1684],
          [1690, 1718],
        ],
      },
    ]),
  );

  fills.push(
    { page: 3, x1: 110, y1: 343, x2: 354, y2: 371, text: 'صفر' },
    { page: 3, x1: 368, y1: 343, x2: 555, y2: 371, text: ar(0) },
  );
  fills.push(
    ...penaltyFills(
      3,
      [
        [620, 648],
        [654, 682],
        [688, 717],
        [723, 751],
        [757, 786],
        [792, 820],
        [826, 854],
      ],
      [114, 396],
      [404, 566],
    ),
  );
  fills.push(
    ...resultFills(
      data,
      3,
      [
        [1025, 1059],
        [1065, 1099],
        [1105, 1139],
        [1145, 1178],
        [1184, 1218],
        [1224, 1258],
        [1264, 1298],
        [1304, 1338],
        [1344, 1384],
      ],
      [114, 396],
      [404, 566],
    ),
  );
  return fills;
}

function buildTechnicalFills(data: StaffEvalSubmission): Fill[] {
  const fills: Fill[] = [
    { page: 1, x1: 455, y1: 424, x2: 598, y2: 454, text: formatDate(data.periodFrom), small: true },
    { page: 1, x1: 248, y1: 424, x2: 398, y2: 454, text: formatDate(data.periodTo), small: true },
    { page: 1, x1: 170, y1: 464, x2: 744, y2: 496, text: ar(data.evalYear), small: true },
    { page: 1, x1: 170, y1: 504, x2: 744, y2: 546, text: data.directorate, small: true },
    { page: 1, x1: 170, y1: 554, x2: 744, y2: 596, text: data.department, small: true },
    { page: 1, x1: 170, y1: 606, x2: 744, y2: 650, text: data.fullName, small: true },
    { page: 1, x1: 690, y1: 718, x2: 1110, y2: 758, text: data.employmentType },
    { page: 1, x1: 270, y1: 718, x2: 668, y2: 758, text: data.jobTitle, small: true },
    { page: 1, x1: 690, y1: 814, x2: 1110, y2: 854, text: formatDate(data.appointmentDate), small: true },
    { page: 1, x1: 270, y1: 814, x2: 668, y2: 854, text: data.education, small: true },
  ];

  fills.push(
    ...scoreFills(data, [
      {
        page: 1,
        x1: 110,
        x2: 224,
        rows: [
          [1050, 1083],
          [1089, 1122],
          [1128, 1162],
          [1168, 1201],
          [1207, 1240],
          [1246, 1275],
          [1281, 1309],
          [1315, 1343],
          [1349, 1378],
          [1384, 1412],
        ],
      },
      {
        page: 1,
        x1: 116,
        x2: 230,
        rows: [
          [1626, 1659],
          [1665, 1698],
          [1704, 1738],
          [1744, 1777],
          [1783, 1816],
          [1822, 1856],
          [1862, 1890],
        ],
      },
      {
        page: 2,
        x1: 158,
        x2: 272,
        rows: [
          [224, 258],
          [264, 297],
          [303, 340],
          [346, 388],
          [394, 436],
          [442, 471],
        ],
      },
    ]),
  );

  fills.push(
    { page: 2, x1: 158, y1: 746, x2: 404, y2: 776, text: 'صفر' },
    { page: 2, x1: 412, y1: 746, x2: 540, y2: 776, text: ar(0) },
  );
  fills.push(
    ...penaltyFills(
      2,
      [
        [974, 1002],
        [1008, 1036],
        [1042, 1071],
        [1077, 1105],
        [1111, 1139],
        [1145, 1174],
        [1180, 1208],
      ],
      [158, 438],
      [446, 608],
    ),
  );
  fills.push(
    ...resultFills(
      data,
      2,
      [
        [1359, 1387],
        [1393, 1421],
        [1427, 1456],
        [1462, 1490],
        [1496, 1524],
        [1530, 1559],
      ],
      [158, 438],
      [446, 608],
    ),
  );
  return fills;
}

async function loadImage(src: string) {
  const image = new Image();
  image.src = src;
  await image.decode();
  return image;
}

async function downloadFormPdf(data: StaffEvalSubmission, fills: Fill[]) {
  await document.fonts.ready;
  const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const template = formTemplate(data.formType);
  for (let page = 1; page <= template.pages; page++) {
    const canvas = document.createElement('canvas');
    canvas.width = PAGE_W;
    canvas.height = PAGE_H;
    const ctx = canvas.getContext('2d');
    if (!ctx) continue;
    const image = await loadImage(`${template.imageBase}/page-${page}.png`);
    ctx.drawImage(image, 0, 0, PAGE_W, PAGE_H);
    ctx.fillStyle = '#1c140e';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.direction = 'rtl';
    for (const fill of fills.filter((item) => item.page === page)) {
      const size = fill.small ? 22 : 26;
      ctx.font = `700 ${size}px Cairo, Tahoma, sans-serif`;
      const maxWidth = fill.x2 - fill.x1 - 8;
      ctx.fillText(fill.text, (fill.x1 + fill.x2) / 2, (fill.y1 + fill.y2) / 2, maxWidth);
    }
    if (page > 1) pdf.addPage();
    pdf.addImage(canvas.toDataURL('image/jpeg', 0.92), 'JPEG', 0, 0, 210, 297);
  }
  pdf.save(`تقييم-${data.fullName}.pdf`);
}

export function StaffEvalPrintPage() {
  const { submissionId = '' } = useParams();
  const [data, setData] = useState<StaffEvalSubmission | null>(null);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [printError, setPrintError] = useState('');

  useEffect(() => {
    let cancelled = false;
    void staffEvalService
      .getSubmission(submissionId)
      .then((found) => {
        if (cancelled) return;
        if (!found) setError('لم يتم العثور على استمارة هذا الموظف');
        else {
          setData(found);
          document.title = `تقييم ${found.fullName}`;
        }
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : 'تعذر فتح الاستمارة');
      });
    return () => {
      cancelled = true;
    };
  }, [submissionId]);

  const fills = useMemo(() => (data?.scores ? buildFills(data) : []), [data]);

  if (error) {
    return <p className="p-8 text-center text-sm font-semibold text-[var(--color-danger)]">{error}</p>;
  }
  if (!data || !data.scores) {
    return <p className="p-8 text-center text-sm">جاري تجهيز الاستمارة...</p>;
  }

  return (
    <div className="eval-print-root min-h-screen bg-[#ece7e1] px-3 py-5 text-black">
      <div className="no-print mx-auto mb-4 flex max-w-[210mm] flex-wrap gap-2">
        <Link to="/staff-eval" className="rounded-xl border border-[var(--color-line)] bg-white px-4 py-2 text-sm font-semibold">
          رجوع
        </Link>
        <button
          type="button"
          disabled={saving}
          onClick={() => {
            setSaving(true);
            setPrintError('');
            void staffEvalService
              .markPrinted(data.id)
              .then(() => downloadFormPdf(data, fills))
              .catch((err) => {
                setPrintError(err instanceof Error ? err.message : 'تعذر حفظ الاستمارة');
              })
              .finally(() => setSaving(false));
          }}
          className="rounded-xl bg-[var(--color-teal)] px-4 py-2 text-sm font-semibold text-white disabled:opacity-60"
        >
          {saving ? 'جاري تجهيز PDF...' : 'حفظ PDF'}
        </button>
        <button
          type="button"
          onClick={() => {
            setPrintError('');
            void staffEvalService
              .markPrinted(data.id)
              .then(() => window.print())
              .catch((err) => {
                setPrintError(err instanceof Error ? err.message : 'تعذر تسجيل الطباعة');
              });
          }}
          className="rounded-xl border border-[var(--color-line)] bg-white px-4 py-2 text-sm font-semibold"
        >
          طباعة
        </button>
      </div>
      {printError ? (
        <p className="no-print mx-auto mb-4 max-w-[210mm] text-sm font-semibold text-[var(--color-danger)]">{printError}</p>
      ) : null}

      {Array.from({ length: formTemplate(data.formType).pages }, (_, idx) => idx + 1).map((page) => (
        <article key={page} className="eval-sheet mx-auto mb-5 bg-white shadow-sm">
          <img
            src={`${formTemplate(data.formType).imageBase}/page-${page}.png`}
            alt={`صفحة ${page} من استمارة التقييم`}
          />
          {fills
            .filter((fill) => fill.page === page)
            .map((fill, idx) => (
              <span
                key={`${page}-${idx}`}
                className={`eval-fill ${fill.small ? 'eval-fill-sm' : ''}`}
                style={boxStyle(fill)}
              >
                {fill.text}
              </span>
            ))}
        </article>
      ))}
    </div>
  );
}
