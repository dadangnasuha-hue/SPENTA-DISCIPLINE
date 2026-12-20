import * as XLSX from 'xlsx';
import { Student, StudentStatus } from '../types';

export interface ParsedStudentRow {
  nis: string;
  nisn: string;
  fullName: string;
  gender: 'L' | 'P';
  className: string;
  parentName: string;
  parentWhatsapp: string;
  status: StudentStatus;
  valid: boolean;
  error?: string;
}

export function downloadStudentTemplateExcel(): void {
  const sampleRows = [
    {
      NIS: '262707099',
      NISN: '0123456799',
      'Nama Lengkap': 'Contoh Siswa Impor',
      'Jenis Kelamin (L/P)': 'L',
      Kelas: 'VII-A',
      'Nama Orang Tua/Wali': 'Bapak Contoh Wali',
      'No. WhatsApp Orang Tua/Wali': '081200000199',
      'Status Siswa': 'Aktif',
    },
  ];
  const worksheet = XLSX.utils.json_to_sheet(sampleRows);
  worksheet['!cols'] = [
    { wch: 14 },
    { wch: 14 },
    { wch: 26 },
    { wch: 20 },
    { wch: 10 },
    { wch: 24 },
    { wch: 26 },
    { wch: 16 },
  ];
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Template Siswa');
  XLSX.writeFile(workbook, 'Template_Impor_Siswa_SPENTA.xlsx');
}

export async function parseStudentExcelFile(file: File): Promise<ParsedStudentRow[]> {
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: 'array' });
  const firstSheetName = workbook.SheetNames[0];
  if (!firstSheetName) {
    return [];
  }
  const sheet = workbook.Sheets[firstSheetName];
  const rawRows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, { defval: '' });

  return rawRows.map((row) => {
    const getCol = (keys: string[]) => {
      for (const key of keys) {
        const foundKey = Object.keys(row).find(
          (k) => k.trim().toLowerCase() === key.toLowerCase()
        );
        if (foundKey !== undefined) {
          return String(row[foundKey] ?? '').trim();
        }
      }
      return '';
    };

    const nis = getCol(['NIS', 'nis']);
    const nisn = getCol(['NISN', 'nisn']);
    const fullName = getCol(['Nama Lengkap', 'Nama', 'nama_lengkap', 'fullName']);
    const genderRaw = getCol(['Jenis Kelamin (L/P)', 'Jenis Kelamin', 'JK', 'gender']).toUpperCase();
    const gender: 'L' | 'P' = genderRaw.startsWith('P') ? 'P' : 'L';
    const className = getCol(['Kelas', 'className']);
    const parentName = getCol(['Nama Orang Tua/Wali', 'Orang Tua', 'Wali', 'parentName']);
    const parentWhatsapp = getCol(['No. WhatsApp Orang Tua/Wali', 'Nomor WhatsApp Orang Tua/Wali', 'WhatsApp', 'No WA', 'parentWhatsapp']);
    const statusRaw = getCol(['Status Siswa', 'Status', 'status']);

    const validStatuses: StudentStatus[] = ['Aktif', 'Dalam Pembinaan', 'Cuti/Pindah', 'Lulus'];
    const status: StudentStatus = validStatuses.includes(statusRaw as StudentStatus)
      ? (statusRaw as StudentStatus)
      : 'Aktif';

    const errors: string[] = [];
    if (!nis) errors.push('NIS kosong');
    if (!nisn) errors.push('NISN kosong');
    if (!fullName) errors.push('Nama kosong');
    if (!className) errors.push('Kelas kosong');

    return {
      nis,
      nisn,
      fullName,
      gender,
      className,
      parentName: parentName || '-',
      parentWhatsapp: parentWhatsapp || '-',
      status,
      valid: errors.length === 0,
      error: errors.join(', '),
    };
  });
}

export function exportRowsToExcel(
  rows: Record<string, string | number>[],
  sheetName: string,
  fileName: string
): void {
  const worksheet = XLSX.utils.json_to_sheet(rows);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, sheetName);
  XLSX.writeFile(workbook, fileName);
}

export function buildExcelBlob(
  rows: Record<string, string | number>[],
  sheetName: string
): Blob {
  const worksheet = XLSX.utils.json_to_sheet(rows);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, sheetName);
  const arrayBuffer = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' });
  return new Blob([arrayBuffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
}

export function exportRowsToCsv(
  rows: Record<string, string | number>[],
  fileName: string
): void {
  if (rows.length === 0) return;
  const worksheet = XLSX.utils.json_to_sheet(rows);
  const csv = XLSX.utils.sheet_to_csv(worksheet);
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', fileName);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function toStudentsFromParsed(rows: ParsedStudentRow[]): Student[] {
  return rows
    .filter((r) => r.valid)
    .map((r, idx) => ({
      id: `std-imp-${Date.now()}-${idx}`,
      nis: r.nis,
      nisn: r.nisn,
      fullName: r.fullName,
      gender: r.gender,
      className: r.className,
      parentName: r.parentName,
      parentWhatsapp: r.parentWhatsapp,
      status: r.status,
    }));
}
