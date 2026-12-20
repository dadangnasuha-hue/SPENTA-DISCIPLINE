import React, { useMemo, useState } from 'react';
import { Plus, Search, Pencil, X, Info } from 'lucide-react';
import { UserAccount, ViolationCategory, ViolationRule } from '../../types';
import { getRoleCapabilities } from '../../utils/rbac';
import { StatusText } from '../StatusText';

interface RulesViewProps {
  rules: ViolationRule[];
  currentUser: UserAccount;
  onAddRule: (rule: Omit<ViolationRule, 'id'>) => void;
  onUpdateRule: (rule: ViolationRule) => void;
  onNotify: (type: 'success' | 'error' | 'info', title: string, desc?: string) => void;
}

const CATEGORIES: ViolationCategory[] = [
  'Kehadiran & Ketepatan Waktu',
  'Kerapian & Atribut',
  'Sikap & Etika',
  'Ketertiban & Lingkungan',
  'Pelanggaran Berat',
];

export const RulesView: React.FC<RulesViewProps> = ({
  rules,
  currentUser,
  onAddRule,
  onUpdateRule,
  onNotify,
}) => {
  const capabilities = getRoleCapabilities(currentUser.role);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('SEMUA');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<ViolationRule | null>(null);
  const [form, setForm] = useState<Omit<ViolationRule, 'id'>>({
    code: '',
    title: '',
    category: 'Kehadiran & Ketepatan Waktu',
    points: 5,
    recommendedAction: '',
    active: true,
  });

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rules.filter((r) => {
      if (categoryFilter !== 'SEMUA' && r.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        r.code.toLowerCase().includes(q) ||
        r.title.toLowerCase().includes(q) ||
        r.recommendedAction.toLowerCase().includes(q)
      );
    });
  }, [rules, search, categoryFilter]);

  const openModal = (rule?: ViolationRule) => {
    if (rule) {
      setEditing(rule);
      setForm({
        code: rule.code,
        title: rule.title,
        category: rule.category,
        points: rule.points,
        recommendedAction: rule.recommendedAction,
        active: rule.active,
      });
    } else {
      setEditing(null);
      setForm({
        code: `TT-${String(rules.length + 1).padStart(2, '0')}`,
        title: '',
        category: 'Kehadiran & Ketepatan Waktu',
        points: 10,
        recommendedAction: '',
        active: true,
      });
    }
    setModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.code.trim() || !form.title.trim() || !form.recommendedAction.trim()) {
      onNotify('error', 'Data tata tertib belum lengkap', 'Kode, jenis pelanggaran, dan tindak lanjut wajib diisi.');
      return;
    }
    if (form.points < 1 || form.points > 100) {
      onNotify('error', 'Bobot poin tidak valid', 'Bobot poin harus bernilai antara 1 hingga 100.');
      return;
    }

    if (editing) {
      onUpdateRule({ id: editing.id, ...form });
      onNotify(
        'success',
        'Aturan tata tertib diperbarui',
        `${form.code} (${form.points} poin) berhasil disimpan.`
      );
    } else {
      onAddRule(form);
      onNotify('success', 'Aturan baru ditambahkan', `${form.code} berhasil ditambahkan ke master tata tertib.`);
    }
    setModalOpen(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Master Tata Tertib</h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Daftar jenis pelanggaran, kategori, bobot poin, dan rekomendasi tindak lanjut SMP Negeri 3 Kota Cirebon.
          </p>
        </div>

        {capabilities.canEditRules && (
          <button
            type="button"
            onClick={() => openModal()}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#0B2545] hover:bg-[#133563] text-white text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer min-h-[40px]"
          >
            <Plus className="w-4 h-4" />
            <span>Tambah Aturan</span>
          </button>
        )}
      </div>

      {!capabilities.canEditRules && (
        <div className="flex items-start gap-3 p-4 rounded-xl bg-sky-50 border border-sky-200 text-xs text-sky-900">
          <Info className="w-4 h-4 text-sky-700 shrink-0 mt-0.5" />
          <span>
            Anda melihat Master Tata Tertib dalam mode baca. Perubahan bobot poin dan ketentuan hanya dapat dilakukan oleh <strong>Administrator</strong> sesuai kebijakan resmi sekolah.
          </span>
        </div>
      )}

      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col md:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari kode, jenis pelanggaran, atau tindak lanjut..."
            className="w-full pl-10 pr-4 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-600"
          />
        </div>
        <select
          aria-label="Filter kategori tata tertib"
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="px-3.5 py-2 text-sm border border-slate-300 rounded-lg bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-sky-600"
        >
          <option value="SEMUA">Semua Kategori</option>
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[860px]">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                <th className="py-3 px-4">Kode</th>
                <th className="py-3 px-4">Jenis Pelanggaran</th>
                <th className="py-3 px-4">Kategori</th>
                <th className="py-3 px-4 text-right">Bobot Poin</th>
                <th className="py-3 px-4">Tindak Lanjut yang Direkomendasikan</th>
                <th className="py-3 px-4">Status</th>
                {capabilities.canEditRules && <th className="py-3 px-4 text-right">Aksi</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {filtered.map((rule) => (
                <tr key={rule.id} className="hover:bg-slate-50/80">
                  <td className="py-3.5 px-4 font-mono text-xs font-semibold text-[#0B2545] whitespace-nowrap">
                    {rule.code}
                  </td>
                  <td className="py-3.5 px-4 font-medium text-slate-900 max-w-xs">
                    {rule.title}
                  </td>
                  <td className="py-3.5 px-4 text-xs text-slate-600">{rule.category}</td>
                  <td className="py-3.5 px-4 text-right font-mono tabular-nums font-bold text-slate-900">
                    {rule.points}
                  </td>
                  <td className="py-3.5 px-4 text-xs text-slate-600 max-w-sm leading-relaxed">
                    {rule.recommendedAction}
                  </td>
                  <td className="py-3.5 px-4">
                    <StatusText status={rule.active ? 'Aktif' : 'Nonaktif'} />
                  </td>
                  {capabilities.canEditRules && (
                    <td className="py-3.5 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => openModal(rule)}
                        aria-label={`Ubah aturan ${rule.code}`}
                        className="p-2 rounded-md text-slate-500 hover:text-sky-700 hover:bg-sky-50 cursor-pointer"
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
                {editing ? `Ubah Aturan ${editing.code}` : 'Tambah Aturan Tata Tertib'}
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
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Kode *
                  </label>
                  <input
                    type="text"
                    value={form.code}
                    onChange={(e) => setForm({ ...form, code: e.target.value })}
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Bobot Poin *
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={100}
                    value={form.points}
                    onChange={(e) => setForm({ ...form, points: Number(e.target.value) })}
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Status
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

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Kategori Pelanggaran *
                </label>
                <select
                  value={form.category}
                  onChange={(e) =>
                    setForm({ ...form, category: e.target.value as ViolationCategory })
                  }
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Jenis Pelanggaran *
                </label>
                <input
                  type="text"
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Tindak Lanjut yang Direkomendasikan *
                </label>
                <textarea
                  rows={3}
                  value={form.recommendedAction}
                  onChange={(e) =>
                    setForm({ ...form, recommendedAction: e.target.value })
                  }
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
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
                  Simpan Perubahan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
