import React, { useMemo, useState } from 'react';
import { Plus, Search, Pencil, X } from 'lucide-react';
import {
  SchoolClass,
  Student,
  Teacher,
  UserAccount,
  UserRole,
  ViolationReport,
} from '../../types';
import { getRoleCapabilities } from '../../utils/rbac';
import { StatusText } from '../StatusText';

interface ClassesViewProps {
  classes: SchoolClass[];
  students: Student[];
  violations: ViolationReport[];
  teachers: Teacher[];
  currentUser: UserAccount;
  onAddClass: (cls: Omit<SchoolClass, 'id'>) => void;
  onUpdateClass: (cls: SchoolClass) => void;
  onNotify: (type: 'success' | 'error' | 'info', title: string, desc?: string) => void;
}

export const ClassesView: React.FC<ClassesViewProps> = ({
  classes,
  students,
  violations,
  teachers,
  currentUser,
  onAddClass,
  onUpdateClass,
  onNotify,
}) => {
  const capabilities = getRoleCapabilities(currentUser.role);
  const [gradeFilter, setGradeFilter] = useState<'SEMUA' | 'VII' | 'VIII' | 'IX'>('SEMUA');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<SchoolClass | null>(null);
  const [form, setForm] = useState<Omit<SchoolClass, 'id'>>({
    name: '',
    grade: 'VII',
    homeroomTeacher: '',
    room: '',
    capacity: 32,
  });

  const filteredClasses = useMemo(() => {
    return classes.filter((c) => {
      if (
        capabilities.scopeToAssignedClassOnly &&
        currentUser.assignedClass &&
        c.name !== currentUser.assignedClass
      ) {
        return false;
      }
      if (gradeFilter !== 'SEMUA' && c.grade !== gradeFilter) return false;
      return true;
    });
  }, [classes, gradeFilter, capabilities.scopeToAssignedClassOnly, currentUser.assignedClass]);

  const openModal = (cls?: SchoolClass) => {
    if (cls) {
      setEditing(cls);
      setForm({
        name: cls.name,
        grade: cls.grade,
        homeroomTeacher: cls.homeroomTeacher,
        room: cls.room,
        capacity: cls.capacity,
      });
    } else {
      setEditing(null);
      setForm({
        name: '',
        grade: 'VII',
        homeroomTeacher: teachers[0]?.fullName || '',
        room: '',
        capacity: 32,
      });
    }
    setModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim() || !form.homeroomTeacher.trim() || !form.room.trim()) {
      onNotify('error', 'Data belum lengkap', 'Nama kelas, wali kelas, dan ruang wajib diisi.');
      return;
    }
    if (editing) {
      onUpdateClass({ id: editing.id, ...form });
      onNotify('success', 'Data kelas diperbarui', `Kelas ${form.name} berhasil disimpan.`);
    } else {
      onAddClass(form);
      onNotify('success', 'Kelas ditambahkan', `Kelas ${form.name} berhasil dibuat.`);
    }
    setModalOpen(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Data Kelas</h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Daftar rombongan belajar, wali kelas, dan ringkasan kedisiplinan per kelas.
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
            {(['SEMUA', 'VII', 'VIII', 'IX'] as const).map((g) => (
              <button
                key={g}
                type="button"
                onClick={() => setGradeFilter(g)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                  gradeFilter === g
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {g === 'SEMUA' ? 'Semua' : `Kelas ${g}`}
              </button>
            ))}
          </div>

          {capabilities.canManageClassesAndTeachers && (
            <button
              type="button"
              onClick={() => openModal()}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#0B2545] hover:bg-[#133563] text-white text-sm font-semibold whitespace-nowrap cursor-pointer min-h-[40px]"
            >
              <Plus className="w-4 h-4" />
              <span>Tambah Kelas</span>
            </button>
          )}
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[760px]">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                <th className="py-3 px-4">Nama Kelas</th>
                <th className="py-3 px-4">Tingkat</th>
                <th className="py-3 px-4">Wali Kelas</th>
                <th className="py-3 px-4">Ruang</th>
                <th className="py-3 px-4 text-right">Siswa Terdaftar</th>
                <th className="py-3 px-4 text-right">Pelanggaran Sah</th>
                <th className="py-3 px-4 text-right">Total Poin Kelas</th>
                {capabilities.canManageClassesAndTeachers && (
                  <th className="py-3 px-4 text-right">Aksi</th>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {filteredClasses.map((cls) => {
                const classStudents = students.filter((s) => s.className === cls.name);
                const classVerified = violations.filter(
                  (v) => v.className === cls.name && v.status === 'Terverifikasi'
                );
                const totalPoints = classVerified.reduce((sum, v) => sum + v.points, 0);

                return (
                  <tr key={cls.id} className="hover:bg-slate-50/80">
                    <td className="py-3 px-4 font-bold text-slate-900">{cls.name}</td>
                    <td className="py-3 px-4 text-slate-700">Tingkat {cls.grade}</td>
                    <td className="py-3 px-4 text-slate-700">{cls.homeroomTeacher}</td>
                    <td className="py-3 px-4 font-mono text-xs text-slate-600">{cls.room}</td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-800">
                      {classStudents.length} / {cls.capacity}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-800">
                      {classVerified.length}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-[#0B2545]">
                      {totalPoints}
                    </td>
                    {capabilities.canManageClassesAndTeachers && (
                      <td className="py-3 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => openModal(cls)}
                          className="p-2 rounded-md text-slate-500 hover:text-sky-700 hover:bg-sky-50 cursor-pointer"
                          aria-label={`Edit kelas ${cls.name}`}
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50">
          <div className="bg-white rounded-2xl border border-slate-200 w-full max-w-md shadow-xl">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
              <h3 className="text-base font-bold text-slate-900">
                {editing ? 'Edit Data Kelas' : 'Tambah Kelas Baru'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Nama Kelas *
                  </label>
                  <input
                    type="text"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="Contoh: VII-C"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Tingkat *
                  </label>
                  <select
                    value={form.grade}
                    onChange={(e) =>
                      setForm({ ...form, grade: e.target.value as 'VII' | 'VIII' | 'IX' })
                    }
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="VII">VII</option>
                    <option value="VIII">VIII</option>
                    <option value="IX">IX</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Wali Kelas *
                </label>
                <input
                  type="text"
                  value={form.homeroomTeacher}
                  onChange={(e) => setForm({ ...form, homeroomTeacher: e.target.value })}
                  placeholder="Nama lengkap wali kelas"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Ruang *
                  </label>
                  <input
                    type="text"
                    value={form.room}
                    onChange={(e) => setForm({ ...form, room: e.target.value })}
                    placeholder="Contoh: R.103"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Kapasitas
                  </label>
                  <input
                    type="number"
                    min={10}
                    max={45}
                    value={form.capacity}
                    onChange={(e) => setForm({ ...form, capacity: Number(e.target.value) })}
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
                  />
                </div>
              </div>
              <div className="pt-4 border-t border-slate-200 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-lg border border-slate-300 text-sm font-medium text-slate-700 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-[#0B2545] text-white text-sm font-semibold cursor-pointer"
                >
                  Simpan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

interface TeachersViewProps {
  teachers: Teacher[];
  classes: SchoolClass[];
  currentUser: UserAccount;
  onAddTeacher: (teacher: Omit<Teacher, 'id'>) => void;
  onUpdateTeacher: (teacher: Teacher) => void;
  onNotify: (type: 'success' | 'error' | 'info', title: string, desc?: string) => void;
}

export const TeachersView: React.FC<TeachersViewProps> = ({
  teachers,
  classes,
  currentUser,
  onAddTeacher,
  onUpdateTeacher,
  onNotify,
}) => {
  const capabilities = getRoleCapabilities(currentUser.role);
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Teacher | null>(null);
  const [form, setForm] = useState<Omit<Teacher, 'id'>>({
    nip: '',
    fullName: '',
    subjectOrPosition: '',
    homeroomClass: '',
    systemRole: UserRole.GURU_PELAPOR,
    phone: '',
    active: true,
  });

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return teachers;
    return teachers.filter(
      (t) =>
        t.fullName.toLowerCase().includes(q) ||
        t.nip.toLowerCase().includes(q) ||
        t.subjectOrPosition.toLowerCase().includes(q)
    );
  }, [teachers, search]);

  const openModal = (teacher?: Teacher) => {
    if (teacher) {
      setEditing(teacher);
      setForm({
        nip: teacher.nip,
        fullName: teacher.fullName,
        subjectOrPosition: teacher.subjectOrPosition,
        homeroomClass: teacher.homeroomClass || '',
        systemRole: teacher.systemRole,
        phone: teacher.phone,
        active: teacher.active,
      });
    } else {
      setEditing(null);
      setForm({
        nip: '',
        fullName: '',
        subjectOrPosition: '',
        homeroomClass: '',
        systemRole: UserRole.GURU_PELAPOR,
        phone: '',
        active: true,
      });
    }
    setModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.fullName.trim() || !form.nip.trim() || !form.subjectOrPosition.trim()) {
      onNotify('error', 'Data guru belum lengkap', 'NIP, nama lengkap, dan jabatan/mapel wajib diisi.');
      return;
    }
    const payload = {
      ...form,
      homeroomClass: form.homeroomClass || undefined,
    };
    if (editing) {
      onUpdateTeacher({ id: editing.id, ...payload });
      onNotify('success', 'Data guru diperbarui', `${form.fullName} berhasil disimpan.`);
    } else {
      onAddTeacher(payload);
      onNotify('success', 'Guru ditambahkan', `${form.fullName} berhasil didaftarkan.`);
    }
    setModalOpen(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Data Guru &amp; Tenaga Pendidik</h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Daftar pendidik dan petugas pembinaan kedisiplinan SMP Negeri 3 Kota Cirebon.
          </p>
        </div>

        {capabilities.canManageClassesAndTeachers && (
          <button
            type="button"
            onClick={() => openModal()}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#0B2545] hover:bg-[#133563] text-white text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer min-h-[40px]"
          >
            <Plus className="w-4 h-4" />
            <span>Tambah Guru</span>
          </button>
        )}
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-4">
        <div className="relative max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama guru, NIP, atau mata pelajaran..."
            className="w-full pl-10 pr-4 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-600"
          />
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[820px]">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                <th className="py-3 px-4">NIP</th>
                <th className="py-3 px-4">Nama Lengkap</th>
                <th className="py-3 px-4">Jabatan / Mapel</th>
                <th className="py-3 px-4">Wali Kelas</th>
                <th className="py-3 px-4">Peran Sistem</th>
                <th className="py-3 px-4">No. Telepon</th>
                <th className="py-3 px-4">Status</th>
                {capabilities.canManageClassesAndTeachers && (
                  <th className="py-3 px-4 text-right">Aksi</th>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {filtered.map((t) => (
                <tr key={t.id} className="hover:bg-slate-50/80">
                  <td className="py-3 px-4 font-mono tabular-nums text-xs text-slate-600">
                    {t.nip}
                  </td>
                  <td className="py-3 px-4 font-semibold text-slate-900">{t.fullName}</td>
                  <td className="py-3 px-4 text-slate-700">{t.subjectOrPosition}</td>
                  <td className="py-3 px-4 text-slate-700">{t.homeroomClass || '-'}</td>
                  <td className="py-3 px-4 text-slate-700">{t.systemRole}</td>
                  <td className="py-3 px-4 font-mono tabular-nums text-xs text-slate-600">
                    {t.phone}
                  </td>
                  <td className="py-3 px-4">
                    <StatusText status={t.active ? 'Aktif' : 'Nonaktif'} />
                  </td>
                  {capabilities.canManageClassesAndTeachers && (
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => openModal(t)}
                        className="p-2 rounded-md text-slate-500 hover:text-sky-700 hover:bg-sky-50 cursor-pointer"
                        aria-label={`Edit ${t.fullName}`}
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50">
          <div className="bg-white rounded-2xl border border-slate-200 w-full max-w-lg shadow-xl">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
              <h3 className="text-base font-bold text-slate-900">
                {editing ? 'Edit Data Guru' : 'Tambah Data Guru'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    NIP *
                  </label>
                  <input
                    type="text"
                    value={form.nip}
                    onChange={(e) => setForm({ ...form, nip: e.target.value })}
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    No. Telepon
                  </label>
                  <input
                    type="text"
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Nama Lengkap &amp; Gelar *
                </label>
                <input
                  type="text"
                  value={form.fullName}
                  onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Jabatan / Mata Pelajaran *
                </label>
                <input
                  type="text"
                  value={form.subjectOrPosition}
                  onChange={(e) => setForm({ ...form, subjectOrPosition: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Peran Sistem
                  </label>
                  <select
                    value={form.systemRole}
                    onChange={(e) =>
                      setForm({ ...form, systemRole: e.target.value as UserRole })
                    }
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                  >
                    {Object.values(UserRole).map((role) => (
                      <option key={role} value={role}>
                        {role}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Wali Kelas (Opsional)
                  </label>
                  <select
                    value={form.homeroomClass || ''}
                    onChange={(e) => setForm({ ...form, homeroomClass: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="">Bukan Wali Kelas</option>
                    {classes.map((c) => (
                      <option key={c.id} value={c.name}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="pt-4 border-t border-slate-200 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-lg border border-slate-300 text-sm font-medium text-slate-700 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-[#0B2545] text-white text-sm font-semibold cursor-pointer"
                >
                  Simpan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
