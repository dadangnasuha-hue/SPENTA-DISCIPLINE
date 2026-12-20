import React, { useMemo, useState } from 'react';
import {
  Search,
  Plus,
  Pencil,
  Trash2,
  FileSpreadsheet,
  Download,
  X,
  AlertTriangle,
} from 'lucide-react';
import {
  SchoolClass,
  Student,
  StudentStatus,
  UserAccount,
} from '../../types';
import { getRoleCapabilities } from '../../utils/rbac';
import {
  downloadStudentTemplateExcel,
  parseStudentExcelFile,
  ParsedStudentRow,
  toStudentsFromParsed,
} from '../../utils/excel';
import { StatusText } from '../StatusText';

interface StudentsViewProps {
  students: Student[];
  classes: SchoolClass[];
  currentUser: UserAccount;
  onAddStudent: (student: Omit<Student, 'id'>) => void;
  onUpdateStudent: (student: Student) => void;
  onDeleteStudent: (studentId: string) => void;
  onImportStudents: (newStudents: Student[]) => void;
  onNotify: (type: 'success' | 'error' | 'info', title: string, desc?: string) => void;
}

const EMPTY_FORM: Omit<Student, 'id'> = {
  nis: '',
  nisn: '',
  fullName: '',
  gender: 'L',
  className: 'VII-A',
  parentName: '',
  parentWhatsapp: '',
  status: 'Aktif',
};

export const StudentsView: React.FC<StudentsViewProps> = ({
  students,
  classes,
  currentUser,
  onAddStudent,
  onUpdateStudent,
  onDeleteStudent,
  onImportStudents,
  onNotify,
}) => {
  const capabilities = getRoleCapabilities(currentUser.role);
  const defaultClassFilter =
    capabilities.scopeToAssignedClassOnly && currentUser.assignedClass
      ? currentUser.assignedClass
      : 'SEMUA';

  const [search, setSearch] = useState('');
  const [classFilter, setClassFilter] = useState<string>(defaultClassFilter);
  const [statusFilter, setStatusFilter] = useState<string>('SEMUA');

  const [formModalOpen, setFormModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState<Omit<Student, 'id'>>(EMPTY_FORM);
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});

  const [deleteTarget, setDeleteTarget] = useState<Student | null>(null);

  const [importModalOpen, setImportModalOpen] = useState(false);
  const [parsedRows, setParsedRows] = useState<ParsedStudentRow[]>([]);
  const [importFileName, setImportFileName] = useState('');

  const filteredStudents = useMemo(() => {
    const q = search.trim().toLowerCase();
    return students.filter((s) => {
      if (
        capabilities.scopeToAssignedClassOnly &&
        currentUser.assignedClass &&
        s.className !== currentUser.assignedClass
      ) {
        return false;
      }
      if (classFilter !== 'SEMUA' && s.className !== classFilter) return false;
      if (statusFilter !== 'SEMUA' && s.status !== statusFilter) return false;
      if (!q) return true;
      return (
        s.fullName.toLowerCase().includes(q) ||
        s.nis.toLowerCase().includes(q) ||
        s.nisn.toLowerCase().includes(q) ||
        s.parentName.toLowerCase().includes(q)
      );
    });
  }, [
    students,
    search,
    classFilter,
    statusFilter,
    capabilities.scopeToAssignedClassOnly,
    currentUser.assignedClass,
  ]);

  const openAddModal = () => {
    setEditingId(null);
    setFormData({
      ...EMPTY_FORM,
      className: classes[0]?.name || 'VII-A',
    });
    setFormErrors({});
    setFormModalOpen(true);
  };

  const openEditModal = (student: Student) => {
    setEditingId(student.id);
    setFormData({
      nis: student.nis,
      nisn: student.nisn,
      fullName: student.fullName,
      gender: student.gender,
      className: student.className,
      parentName: student.parentName,
      parentWhatsapp: student.parentWhatsapp,
      status: student.status,
    });
    setFormErrors({});
    setFormModalOpen(true);
  };

  const validateForm = (): boolean => {
    const errs: Record<string, string> = {};
    if (!formData.nis.trim()) errs.nis = 'NIS wajib diisi.';
    if (!/^\d{6,12}$/.test(formData.nis.trim())) {
      errs.nis = 'NIS harus berupa 6–12 digit angka.';
    }
    if (!/^\d{10}$/.test(formData.nisn.trim())) {
      errs.nisn = 'NISN harus tepat 10 digit angka.';
    }
    if (formData.fullName.trim().length < 3) {
      errs.fullName = 'Nama lengkap minimal 3 karakter.';
    }
    if (!formData.parentName.trim()) {
      errs.parentName = 'Nama orang tua/wali wajib diisi.';
    }
    if (!/^(\+?62|0)8\d{7,12}$/.test(formData.parentWhatsapp.replace(/[\s-]/g, ''))) {
      errs.parentWhatsapp = 'Format nomor WhatsApp tidak valid (contoh: 081200000101).';
    }
    setFormErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSaveStudent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;

    if (editingId) {
      onUpdateStudent({ id: editingId, ...formData });
      onNotify('success', 'Data siswa diperbarui', `${formData.fullName} berhasil disimpan.`);
    } else {
      onAddStudent(formData);
      onNotify('success', 'Siswa ditambahkan', `${formData.fullName} berhasil didaftarkan.`);
    }
    setFormModalOpen(false);
  };

  const handleExcelFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImportFileName(file.name);
    try {
      const rows = await parseStudentExcelFile(file);
      setParsedRows(rows);
      if (rows.length === 0) {
        onNotify('error', 'Berkas kosong', 'Tidak ditemukan baris data siswa pada lembar kerja pertama.');
      }
    } catch {
      onNotify('error', 'Gagal membaca Excel', 'Pastikan format berkas adalah .xlsx, .xls, atau .csv.');
    }
  };

  const handleConfirmImport = () => {
    const validStudents = toStudentsFromParsed(parsedRows);
    if (validStudents.length === 0) {
      onNotify('error', 'Tidak ada baris valid', 'Perbaiki kolom NIS, NISN, Nama, atau Kelas terlebih dahulu.');
      return;
    }
    onImportStudents(validStudents);
    onNotify(
      'success',
      'Impor Excel berhasil',
      `${validStudents.length} data siswa ditambahkan ke tabel.`
    );
    setImportModalOpen(false);
    setParsedRows([]);
    setImportFileName('');
  };

  return (
    <div className="space-y-6">
      {/* Header & Primary Actions */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Data Siswa</h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Basis data peserta didik SMP Negeri 3 Kota Cirebon (menggunakan data contoh untuk demonstrasi).
          </p>
        </div>

        {capabilities.canManageStudents && (
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                setParsedRows([]);
                setImportFileName('');
                setImportModalOpen(true);
              }}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[40px]"
            >
              <FileSpreadsheet className="w-4 h-4 text-sky-700" />
              <span>Impor Excel</span>
            </button>
            <button
              type="button"
              onClick={openAddModal}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#0B2545] hover:bg-[#133563] text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[40px]"
            >
              <Plus className="w-4 h-4" />
              <span>Tambah Siswa</span>
            </button>
          </div>
        )}
      </div>

      {/* Filters Bar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col md:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama siswa, NIS, NISN, atau nama orang tua..."
            className="w-full pl-10 pr-4 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-600"
          />
        </div>

        <div className="flex flex-col sm:flex-row gap-3 shrink-0">
          <select
            aria-label="Filter kelas"
            value={classFilter}
            onChange={(e) => setClassFilter(e.target.value)}
            disabled={Boolean(capabilities.scopeToAssignedClassOnly && currentUser.assignedClass)}
            className="px-3.5 py-2 text-sm border border-slate-300 rounded-lg bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-sky-600 disabled:bg-slate-100"
          >
            <option value="SEMUA">Semua Kelas</option>
            {classes.map((cls) => (
              <option key={cls.id} value={cls.name}>
                Kelas {cls.name}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter status siswa"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3.5 py-2 text-sm border border-slate-300 rounded-lg bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-sky-600"
          >
            <option value="SEMUA">Semua Status</option>
            <option value="Aktif">Aktif</option>
            <option value="Dalam Pembinaan">Dalam Pembinaan</option>
            <option value="Cuti/Pindah">Cuti/Pindah</option>
            <option value="Lulus">Lulus</option>
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[920px]">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                <th className="py-3 px-4">NIS</th>
                <th className="py-3 px-4">NISN</th>
                <th className="py-3 px-4">Nama Lengkap</th>
                <th className="py-3 px-4">L/P</th>
                <th className="py-3 px-4">Kelas</th>
                <th className="py-3 px-4">Nama Orang Tua/Wali</th>
                <th className="py-3 px-4">No. WhatsApp Ortu</th>
                <th className="py-3 px-4">Status Siswa</th>
                {capabilities.canManageStudents && (
                  <th className="py-3 px-4 text-right">Aksi</th>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {filteredStudents.length === 0 ? (
                <tr>
                  <td
                    colSpan={capabilities.canManageStudents ? 9 : 8}
                    className="py-10 text-center text-slate-500"
                  >
                    Tidak ada data siswa yang sesuai dengan filter pencarian.
                  </td>
                </tr>
              ) : (
                filteredStudents.map((s) => (
                  <tr key={s.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3 px-4 font-mono tabular-nums text-xs text-slate-700">
                      {s.nis}
                    </td>
                    <td className="py-3 px-4 font-mono tabular-nums text-xs text-slate-500">
                      {s.nisn}
                    </td>
                    <td className="py-3 px-4 font-semibold text-slate-900">
                      {s.fullName}
                    </td>
                    <td className="py-3 px-4 text-slate-700">{s.gender}</td>
                    <td className="py-3 px-4 font-medium text-slate-800">{s.className}</td>
                    <td className="py-3 px-4 text-slate-700">{s.parentName}</td>
                    <td className="py-3 px-4 font-mono tabular-nums text-xs text-slate-700">
                      {s.parentWhatsapp}
                    </td>
                    <td className="py-3 px-4">
                      <StatusText status={s.status} />
                    </td>
                    {capabilities.canManageStudents && (
                      <td className="py-3 px-4 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openEditModal(s)}
                            title="Edit data siswa"
                            aria-label={`Edit ${s.fullName}`}
                            className="p-2 rounded-md text-slate-500 hover:text-sky-700 hover:bg-sky-50 cursor-pointer"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(s)}
                            title="Hapus data siswa"
                            aria-label={`Hapus ${s.fullName}`}
                            className="p-2 rounded-md text-slate-500 hover:text-red-700 hover:bg-red-50 cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    )}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <div className="px-4 py-3 bg-slate-50 border-t border-slate-200 flex items-center justify-between text-xs text-slate-500">
          <span>
            Menampilkan <strong className="font-mono tabular-nums text-slate-800">{filteredStudents.length}</strong> dari{' '}
            <strong className="font-mono tabular-nums text-slate-800">{students.length}</strong> siswa
          </span>
          <span>Data demonstrasi non-pribadi</span>
        </div>
      </div>

      {/* Add/Edit Student Modal */}
      {formModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50">
          <div className="bg-white rounded-2xl border border-slate-200 w-full max-w-lg max-h-[90vh] overflow-y-auto shadow-xl">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
              <h3 className="text-base font-bold text-slate-900">
                {editingId ? 'Edit Data Siswa' : 'Tambah Data Siswa'}
              </h3>
              <button
                type="button"
                onClick={() => setFormModalOpen(false)}
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-md cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveStudent} className="p-6 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    NIS *
                  </label>
                  <input
                    type="text"
                    value={formData.nis}
                    onChange={(e) => setFormData({ ...formData, nis: e.target.value })}
                    placeholder="Contoh: 262707015"
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-600"
                  />
                  {formErrors.nis && (
                    <p className="text-xs text-red-600 mt-1">{formErrors.nis}</p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    NISN (10 digit) *
                  </label>
                  <input
                    type="text"
                    value={formData.nisn}
                    onChange={(e) => setFormData({ ...formData, nisn: e.target.value })}
                    placeholder="Contoh: 0123456715"
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-600"
                  />
                  {formErrors.nisn && (
                    <p className="text-xs text-red-600 mt-1">{formErrors.nisn}</p>
                  )}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Nama Lengkap *
                </label>
                <input
                  type="text"
                  value={formData.fullName}
                  onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                  placeholder="Nama lengkap siswa"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-600"
                />
                {formErrors.fullName && (
                  <p className="text-xs text-red-600 mt-1">{formErrors.fullName}</p>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Jenis Kelamin *
                  </label>
                  <select
                    value={formData.gender}
                    onChange={(e) =>
                      setFormData({ ...formData, gender: e.target.value as 'L' | 'P' })
                    }
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-sky-600"
                  >
                    <option value="L">Laki-laki (L)</option>
                    <option value="P">Perempuan (P)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Kelas *
                  </label>
                  <select
                    value={formData.className}
                    onChange={(e) => setFormData({ ...formData, className: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-sky-600"
                  >
                    {classes.map((cls) => (
                      <option key={cls.id} value={cls.name}>
                        {cls.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Status Siswa *
                  </label>
                  <select
                    value={formData.status}
                    onChange={(e) =>
                      setFormData({ ...formData, status: e.target.value as StudentStatus })
                    }
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-sky-600"
                  >
                    <option value="Aktif">Aktif</option>
                    <option value="Dalam Pembinaan">Dalam Pembinaan</option>
                    <option value="Cuti/Pindah">Cuti/Pindah</option>
                    <option value="Lulus">Lulus</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Nama Orang Tua/Wali *
                  </label>
                  <input
                    type="text"
                    value={formData.parentName}
                    onChange={(e) => setFormData({ ...formData, parentName: e.target.value })}
                    placeholder="Contoh: Bapak Ahmad"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-600"
                  />
                  {formErrors.parentName && (
                    <p className="text-xs text-red-600 mt-1">{formErrors.parentName}</p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    No. WhatsApp Orang Tua/Wali *
                  </label>
                  <input
                    type="text"
                    value={formData.parentWhatsapp}
                    onChange={(e) =>
                      setFormData({ ...formData, parentWhatsapp: e.target.value })
                    }
                    placeholder="Contoh: 081200000199"
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-600"
                  />
                  {formErrors.parentWhatsapp && (
                    <p className="text-xs text-red-600 mt-1">{formErrors.parentWhatsapp}</p>
                  )}
                </div>
              </div>

              <div className="pt-4 border-t border-slate-200 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setFormModalOpen(false)}
                  className="px-4 py-2 rounded-lg border border-slate-300 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-[#0B2545] hover:bg-[#133563] text-white text-sm font-semibold cursor-pointer"
                >
                  Simpan Data
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50">
          <div className="bg-white rounded-2xl border border-slate-200 w-full max-w-md p-6 shadow-xl">
            <div className="flex items-start gap-3">
              <div className="p-2.5 rounded-lg bg-red-50 text-red-600 shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900">Hapus Data Siswa?</h3>
                <p className="text-sm text-slate-600 mt-1">
                  Anda akan menghapus <strong>{deleteTarget.fullName}</strong> (NIS{' '}
                  <span className="font-mono">{deleteTarget.nis}</span>) dari daftar siswa.
                </p>
              </div>
            </div>
            <div className="mt-6 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2 rounded-lg border border-slate-300 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => {
                  onDeleteStudent(deleteTarget.id);
                  onNotify('info', 'Data siswa dihapus', `${deleteTarget.fullName} dihapus.`);
                  setDeleteTarget(null);
                }}
                className="px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-sm font-semibold cursor-pointer"
              >
                Ya, Hapus
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Excel Import Modal */}
      {importModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50">
          <div className="bg-white rounded-2xl border border-slate-200 w-full max-w-3xl max-h-[90vh] overflow-y-auto shadow-xl">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
              <div>
                <h3 className="text-base font-bold text-slate-900">Impor Data Siswa dari Excel</h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Mendukung format .xlsx, .xls, dan .csv
                </p>
              </div>
              <button
                type="button"
                onClick={() => setImportModalOpen(false)}
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-md cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-xl bg-sky-50 border border-sky-200">
                <div className="text-xs text-sky-900">
                  <p className="font-semibold">Gunakan Template Resmi SPENTA</p>
                  <p className="mt-0.5 text-sky-800">
                    Pastikan kolom berisi NIS, NISN, Nama Lengkap, Jenis Kelamin (L/P), Kelas, Nama Orang Tua/Wali, dan No. WhatsApp.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={downloadStudentTemplateExcel}
                  className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-white border border-sky-300 text-sky-900 text-xs font-semibold hover:bg-sky-100 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  <span>Unduh Template (.xlsx)</span>
                </button>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-2">
                  Pilih Berkas Excel / CSV
                </label>
                <input
                  type="file"
                  accept=".xlsx,.xls,.csv"
                  onChange={handleExcelFileChange}
                  className="block w-full text-sm text-slate-600 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border file:border-slate-300 file:text-xs file:font-semibold file:bg-slate-50 file:text-slate-700 hover:file:bg-slate-100 cursor-pointer"
                />
                {importFileName && (
                  <p className="text-xs text-slate-500 mt-1.5">
                    Berkas dipilih: <span className="font-mono text-slate-800">{importFileName}</span>
                  </p>
                )}
              </div>

              {parsedRows.length > 0 && (
                <div className="border border-slate-200 rounded-xl overflow-hidden">
                  <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-700">
                    Pratinjau Data ({parsedRows.filter((r) => r.valid).length} valid dari {parsedRows.length} baris)
                  </div>
                  <div className="max-h-60 overflow-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                        <tr>
                          <th className="py-2 px-3">NIS</th>
                          <th className="py-2 px-3">NISN</th>
                          <th className="py-2 px-3">Nama Lengkap</th>
                          <th className="py-2 px-3">Kelas</th>
                          <th className="py-2 px-3">Validasi</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {parsedRows.map((row, idx) => (
                          <tr key={idx}>
                            <td className="py-2 px-3 font-mono">{row.nis || '-'}</td>
                            <td className="py-2 px-3 font-mono">{row.nisn || '-'}</td>
                            <td className="py-2 px-3 font-medium">{row.fullName || '-'}</td>
                            <td className="py-2 px-3">{row.className || '-'}</td>
                            <td className="py-2 px-3">
                              {row.valid ? (
                                <span className="text-emerald-700 font-semibold">Valid</span>
                              ) : (
                                <span className="text-red-600 font-semibold">{row.error}</span>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              <div className="pt-4 border-t border-slate-200 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setImportModalOpen(false)}
                  className="px-4 py-2 rounded-lg border border-slate-300 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="button"
                  disabled={parsedRows.filter((r) => r.valid).length === 0}
                  onClick={handleConfirmImport}
                  className="px-4 py-2 rounded-lg bg-[#0B2545] hover:bg-[#133563] disabled:bg-slate-300 text-white text-sm font-semibold cursor-pointer"
                >
                  Impor Baris Valid
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
