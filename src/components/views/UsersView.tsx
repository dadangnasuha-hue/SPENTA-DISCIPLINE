import React, { useMemo, useState } from 'react';
import { Plus, Search, Pencil, X } from 'lucide-react';
import { SchoolClass, UserAccount, UserRole } from '../../types';
import { ROLE_MATRIX, hasPrimaryAccess } from '../../utils/rbac';
import { StatusText } from '../StatusText';

interface UsersViewProps {
  users: UserAccount[];
  classes: SchoolClass[];
  currentUser: UserAccount;
  onAddUser: (user: Omit<UserAccount, 'id'>) => void;
  onUpdateUser: (user: UserAccount) => void;
  onNotify: (type: 'success' | 'error' | 'info', title: string, desc?: string) => void;
}

export const UsersView: React.FC<UsersViewProps> = ({
  users,
  classes,
  currentUser,
  onAddUser,
  onUpdateUser,
  onNotify,
}) => {
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<UserAccount | null>(null);
  const [form, setForm] = useState<Omit<UserAccount, 'id'>>({
    username: '',
    password: 'demo123',
    fullName: '',
    nip: '',
    role: UserRole.GURU_PELAPOR,
    assignedClass: '',
    email: '',
    active: true,
  });

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return users;
    return users.filter(
      (u) =>
        u.fullName.toLowerCase().includes(q) ||
        u.username.toLowerCase().includes(q) ||
        u.role.toLowerCase().includes(q)
    );
  }, [users, search]);

  const openModal = (user?: UserAccount) => {
    if (user) {
      setEditing(user);
      setForm({
        username: user.username,
        password: user.password || 'demo123',
        fullName: user.fullName,
        nip: user.nip,
        role: user.role,
        assignedClass: user.assignedClass || '',
        email: user.email,
        active: user.active,
        lastLogin: user.lastLogin,
      });
    } else {
      setEditing(null);
      setForm({
        username: '',
        password: 'demo123',
        fullName: '',
        nip: '',
        role: UserRole.GURU_PELAPOR,
        assignedClass: '',
        email: '',
        active: true,
      });
    }
    setModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.username.trim() || !form.fullName.trim()) {
      onNotify('error', 'Data pengguna belum lengkap', 'Username dan nama lengkap wajib diisi.');
      return;
    }
    const payload: Omit<UserAccount, 'id'> = {
      ...form,
      assignedClass:
        form.role === UserRole.WALI_KELAS && form.assignedClass
          ? form.assignedClass
          : undefined,
    };

    if (editing) {
      onUpdateUser({ id: editing.id, ...payload });
      onNotify('success', 'Akun pengguna diperbarui', `${form.username} berhasil disimpan.`);
    } else {
      onAddUser(payload);
      onNotify('success', 'Pengguna ditambahkan', `${form.username} siap digunakan pada mode demo.`);
    }
    setModalOpen(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Manajemen Pengguna &amp; Peran</h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Dashboard tampil untuk semua akun sesuai kewenangannya. Hak akses utama dimiliki Administrator, Kepala Sekolah, dan Wakasek Kesiswaan; Guru BK mengelola 6 modul disiplin &amp; konseling; Wali Kelas dan Guru Pelapor mengakses Input Pelanggaran serta Rekapitulasi Poin.
          </p>
        </div>

        <button
          type="button"
          onClick={() => openModal()}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#0B2545] hover:bg-[#133563] text-white text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer min-h-[40px]"
        >
          <Plus className="w-4 h-4" />
          <span>Tambah Pengguna</span>
        </button>
      </div>

      {/* Role Matrix Summary */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {Object.values(UserRole).map((role) => {
          const isPrimary = hasPrimaryAccess(role);
          return (
            <div
              key={role}
              className={`rounded-xl p-4 border ${
                isPrimary
                  ? 'bg-sky-50/70 border-sky-300'
                  : 'bg-white border-slate-200'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-slate-900">{role}</h3>
                <span
                  className={`font-mono text-xs font-semibold ${
                    isPrimary ? 'text-[#0B2545]' : 'text-slate-600'
                  }`}
                >
                  {isPrimary
                    ? `Akses Utama (${ROLE_MATRIX[role].allowedMenus.length} menu)`
                    : `${ROLE_MATRIX[role].allowedMenus.length} menu`}
                </span>
              </div>
              <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
                {ROLE_MATRIX[role].description}
              </p>
            </div>
          );
        })}
      </div>

      {/* Search */}
      <div className="bg-white border border-slate-200 rounded-xl p-4">
        <div className="relative max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari username, nama petugas, atau peran..."
            className="w-full pl-10 pr-4 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-600"
          />
        </div>
      </div>

      {/* Users Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[840px]">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                <th className="py-3 px-4">Username</th>
                <th className="py-3 px-4">Nama Lengkap</th>
                <th className="py-3 px-4">Peran</th>
                <th className="py-3 px-4">Kelas Binaan</th>
                <th className="py-3 px-4">Login Terakhir</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {filtered.map((u) => (
                <tr key={u.id} className="hover:bg-slate-50/80">
                  <td className="py-3.5 px-4 font-mono text-xs font-semibold text-[#0B2545]">
                    {u.username}
                  </td>
                  <td className="py-3.5 px-4">
                    <p className="font-semibold text-slate-900">{u.fullName}</p>
                    <p className="text-xs text-slate-500">{u.email}</p>
                  </td>
                  <td className="py-3.5 px-4 font-medium text-slate-800">{u.role}</td>
                  <td className="py-3.5 px-4 text-slate-700">{u.assignedClass || '-'}</td>
                  <td className="py-3.5 px-4 font-mono tabular-nums text-xs text-slate-500">
                    {u.lastLogin || '-'}
                  </td>
                  <td className="py-3.5 px-4">
                    <StatusText status={u.active ? 'Aktif' : 'Nonaktif'} />
                  </td>
                  <td className="py-3.5 px-4 text-right">
                    <button
                      type="button"
                      onClick={() => openModal(u)}
                      disabled={u.id === currentUser.id && !u.active}
                      className="p-2 rounded-md text-slate-500 hover:text-sky-700 hover:bg-sky-50 cursor-pointer"
                      aria-label={`Edit pengguna ${u.username}`}
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                  </td>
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
                {editing ? `Edit Pengguna: ${editing.username}` : 'Tambah Pengguna Baru'}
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
                    Username *
                  </label>
                  <input
                    type="text"
                    value={form.username}
                    onChange={(e) => setForm({ ...form, username: e.target.value })}
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Password Demo
                  </label>
                  <input
                    type="text"
                    value={form.password || ''}
                    onChange={(e) => setForm({ ...form, password: e.target.value })}
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Nama Lengkap *
                </label>
                <input
                  type="text"
                  value={form.fullName}
                  onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Email Dinas
                  </label>
                  <input
                    type="email"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    NIP
                  </label>
                  <input
                    type="text"
                    value={form.nip}
                    onChange={(e) => setForm({ ...form, nip: e.target.value })}
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Peran
                  </label>
                  <select
                    value={form.role}
                    onChange={(e) =>
                      setForm({ ...form, role: e.target.value as UserRole })
                    }
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                  >
                    {Object.values(UserRole).map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Kelas Binaan
                  </label>
                  <select
                    value={form.assignedClass || ''}
                    disabled={form.role !== UserRole.WALI_KELAS}
                    onChange={(e) =>
                      setForm({ ...form, assignedClass: e.target.value })
                    }
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white disabled:bg-slate-100"
                  >
                    <option value="">-</option>
                    {classes.map((c) => (
                      <option key={c.id} value={c.name}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Status Akun
                  </label>
                  <select
                    value={form.active ? 'aktif' : 'nonaktif'}
                    onChange={(e) =>
                      setForm({ ...form, active: e.target.value === 'aktif' })
                    }
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="aktif">Aktif</option>
                    <option value="nonaktif">Nonaktif</option>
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
                  Simpan Pengguna
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
