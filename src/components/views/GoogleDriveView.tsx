import React, { useCallback, useEffect, useState } from 'react';
import {
  FolderPlus,
  Upload,
  RefreshCw,
  Search,
  ExternalLink,
  Pencil,
  Trash2,
  History,
  File,
  Folder,
  AlertCircle,
  X,
  HardDrive,
} from 'lucide-react';
import { User } from 'firebase/auth';
import {
  createDriveFolder,
  deleteDriveFilePermanent,
  DriveActivitySummary,
  DriveAuthError,
  DriveFileItem,
  listDriveFiles,
  queryDriveFileActivity,
  renameDriveFile,
  trashDriveFile,
  uploadFileToDrive,
} from '../../services/googleDriveService';
import { GoogleSignInButton } from '../GoogleSignInButton';

interface GoogleDriveViewProps {
  googleUser: User | null;
  googleAccessToken: string | null;
  isSigningIn: boolean;
  onGoogleSignIn: () => Promise<void>;
  onGoogleDisconnect: () => Promise<void>;
  onTokenExpired: () => void;
  onNotify: (type: 'success' | 'error' | 'info', title: string, desc?: string) => void;
}

type ConfirmAction =
  | { type: 'rename'; file: DriveFileItem; nextName: string }
  | { type: 'trash'; file: DriveFileItem }
  | { type: 'delete'; file: DriveFileItem };

function formatBytes(sizeStr?: string): string {
  if (!sizeStr) return '-';
  const bytes = Number(sizeStr);
  if (Number.isNaN(bytes) || bytes === 0) return '-';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function formatMimeLabel(mimeType: string): string {
  if (mimeType === 'application/vnd.google-apps.folder') return 'Folder';
  if (mimeType === 'application/vnd.google-apps.document') return 'Google Docs';
  if (mimeType === 'application/vnd.google-apps.spreadsheet') return 'Google Sheets';
  if (mimeType === 'application/vnd.google-apps.presentation') return 'Google Slides';
  if (mimeType === 'application/pdf') return 'PDF';
  if (mimeType.includes('spreadsheetml')) return 'Excel (.xlsx)';
  if (mimeType.startsWith('image/')) return 'Gambar';
  return 'Berkas';
}

export const GoogleDriveView: React.FC<GoogleDriveViewProps> = ({
  googleUser,
  googleAccessToken,
  isSigningIn,
  onGoogleSignIn,
  onGoogleDisconnect,
  onTokenExpired,
  onNotify,
}) => {
  const [files, setFiles] = useState<DriveFileItem[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [mimeFilter, setMimeFilter] = useState<'all' | 'folder' | 'docs' | 'media'>('all');

  const [folderModalOpen, setFolderModalOpen] = useState(false);
  const [newFolderName, setNewFolderName] = useState('Arsip SPENTA DISCIPLINE');
  const [isMutating, setIsMutating] = useState(false);

  const [confirmAction, setConfirmAction] = useState<ConfirmAction | null>(null);

  const [activityTarget, setActivityTarget] = useState<DriveFileItem | null>(null);
  const [activityItems, setActivityItems] = useState<DriveActivitySummary[]>([]);
  const [isLoadingActivity, setIsLoadingActivity] = useState(false);

  const fetchFiles = useCallback(async () => {
    if (!googleAccessToken) return;
    setIsLoading(true);
    setErrorMsg(null);
    try {
      const result = await listDriveFiles(googleAccessToken, {
        searchQuery,
        mimeFilter: mimeFilter === 'all' ? undefined : mimeFilter,
      });
      setFiles(result);
    } catch (err) {
      if (err instanceof DriveAuthError) {
        setErrorMsg(err.message);
        onTokenExpired();
      } else {
        setErrorMsg(
          err instanceof Error
            ? err.message
            : 'Gagal memuat daftar berkas dari Google Drive.'
        );
      }
    } finally {
      setIsLoading(false);
    }
  }, [googleAccessToken, searchQuery, mimeFilter, onTokenExpired]);

  useEffect(() => {
    if (googleAccessToken) {
      fetchFiles();
    } else {
      setFiles([]);
      setErrorMsg(null);
    }
  }, [googleAccessToken, fetchFiles]);

  const handleUploadFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !googleAccessToken) return;

    setIsMutating(true);
    try {
      const created = await uploadFileToDrive(
        googleAccessToken,
        file,
        file.name,
        file.type || 'application/octet-stream'
      );
      onNotify(
        'success',
        'Berkas diunggah ke Google Drive',
        `"${created.name}" berhasil disimpan ke Google Drive.`
      );
      await fetchFiles();
    } catch (err) {
      if (err instanceof DriveAuthError) {
        onTokenExpired();
      }
      onNotify(
        'error',
        'Gagal mengunggah berkas',
        err instanceof Error ? err.message : 'Terjadi kesalahan saat mengunggah ke Drive.'
      );
    } finally {
      setIsMutating(false);
    }
  };

  const handleCreateFolder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!googleAccessToken || !newFolderName.trim()) return;
    setIsMutating(true);
    try {
      const folder = await createDriveFolder(googleAccessToken, newFolderName.trim());
      onNotify(
        'success',
        'Folder Google Drive dibuat',
        `Folder "${folder.name}" berhasil dibuat.`
      );
      setFolderModalOpen(false);
      await fetchFiles();
    } catch (err) {
      if (err instanceof DriveAuthError) {
        onTokenExpired();
      }
      onNotify(
        'error',
        'Gagal membuat folder',
        err instanceof Error ? err.message : 'Terjadi kesalahan.'
      );
    } finally {
      setIsMutating(false);
    }
  };

  const handleExecuteConfirmedAction = async () => {
    if (!confirmAction || !googleAccessToken) return;
    setIsMutating(true);
    try {
      if (confirmAction.type === 'rename') {
        const trimmed = confirmAction.nextName.trim();
        if (!trimmed) {
          onNotify('error', 'Nama berkas tidak boleh kosong', 'Masukkan nama baru yang valid.');
          setIsMutating(false);
          return;
        }
        await renameDriveFile(googleAccessToken, confirmAction.file.id, trimmed);
        onNotify(
          'success',
          'Nama berkas diperbarui',
          `"${confirmAction.file.name}" diubah menjadi "${trimmed}".`
        );
      } else if (confirmAction.type === 'trash') {
        await trashDriveFile(googleAccessToken, confirmAction.file.id);
        onNotify(
          'info',
          'Dipindahkan ke Sampah Drive',
          `"${confirmAction.file.name}" dipindahkan ke Sampah Google Drive.`
        );
      } else if (confirmAction.type === 'delete') {
        await deleteDriveFilePermanent(googleAccessToken, confirmAction.file.id);
        onNotify(
          'info',
          'Berkas dihapus permanen',
          `"${confirmAction.file.name}" telah dihapus dari Google Drive.`
        );
      }
      setConfirmAction(null);
      await fetchFiles();
    } catch (err) {
      if (err instanceof DriveAuthError) {
        onTokenExpired();
      }
      onNotify(
        'error',
        'Operasi Google Drive gagal',
        err instanceof Error ? err.message : 'Terjadi kesalahan.'
      );
    } finally {
      setIsMutating(false);
    }
  };

  const handleOpenActivity = async (file: DriveFileItem) => {
    if (!googleAccessToken) return;
    setActivityTarget(file);
    setActivityItems([]);
    setIsLoadingActivity(true);
    try {
      const items = await queryDriveFileActivity(googleAccessToken, file.id);
      setActivityItems(items);
    } catch (err) {
      if (err instanceof DriveAuthError) {
        onTokenExpired();
      }
      onNotify(
        'error',
        'Gagal memuat riwayat aktivitas',
        err instanceof Error ? err.message : 'Tidak dapat membaca aktivitas berkas.'
      );
    } finally {
      setIsLoadingActivity(false);
    }
  };

  // Signed-out gate for Google Drive (never render mocked/fake Drive files)
  if (!googleAccessToken) {
    return (
      <div className="space-y-6">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Arsip Google Drive</h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Hubungkan akun Google Anda untuk mengakses, mengunggah, dan mengelola berkas arsip kedisiplinan di Google Drive.
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-8 max-w-2xl">
          <div className="flex items-start gap-4">
            <div className="p-3 rounded-xl bg-sky-50 border border-sky-200 text-[#0B2545] shrink-0">
              <HardDrive className="w-6 h-6" />
            </div>
            <div className="space-y-4">
              <div>
                <h3 className="text-lg font-bold text-slate-900">
                  Sambungkan Google Drive Sekolah
                </h3>
                <p className="text-sm text-slate-600 mt-1 leading-relaxed">
                  Setelah masuk dengan Google, Anda dapat menelusuri berkas Google Drive secara langsung, membuat folder arsip SMP Negeri 3 Kota Cirebon, mengunggah lampiran bukti atau laporan Excel kedisiplinan, serta melihat riwayat aktivitas berkas.
                </p>
              </div>

              {errorMsg && (
                <div className="flex items-start gap-2.5 p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800">
                  <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                  <span>{errorMsg}</span>
                </div>
              )}

              <div className="pt-1">
                <GoogleSignInButton
                  onClick={onGoogleSignIn}
                  disabled={isSigningIn}
                  label={isSigningIn ? 'Menghubungkan...' : 'Sign in with Google'}
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Arsip Google Drive</h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Terhubung sebagai{' '}
            <strong className="text-slate-800">
              {googleUser?.displayName || googleUser?.email || 'Akun Google'}
            </strong>
            {googleUser?.email ? ` (${googleUser.email})` : ''}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => {
              setNewFolderName('Arsip SPENTA DISCIPLINE');
              setFolderModalOpen(true);
            }}
            disabled={isMutating}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-sm font-medium cursor-pointer min-h-[40px]"
          >
            <FolderPlus className="w-4 h-4 text-sky-700" />
            <span>Buat Folder</span>
          </button>

          <label className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#0B2545] hover:bg-[#133563] text-white text-sm font-semibold cursor-pointer min-h-[40px]">
            <Upload className="w-4 h-4" />
            <span>{isMutating ? 'Memproses...' : 'Unggah ke Drive'}</span>
            <input
              type="file"
              onChange={handleUploadFile}
              disabled={isMutating}
              className="hidden"
            />
          </label>

          <button
            type="button"
            onClick={onGoogleDisconnect}
            className="px-3.5 py-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 text-xs font-semibold cursor-pointer min-h-[40px]"
          >
            Putuskan Google
          </button>
        </div>
      </div>

      {/* Error / Re-auth Banner */}
      {errorMsg && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-xl bg-red-50 border border-red-200 text-xs text-red-900">
          <div className="flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={fetchFiles}
              className="px-3 py-1.5 rounded-md bg-white border border-red-200 text-red-800 font-semibold cursor-pointer"
            >
              Coba Lagi
            </button>
            <button
              type="button"
              onClick={onGoogleSignIn}
              className="px-3 py-1.5 rounded-md bg-red-600 text-white font-semibold cursor-pointer"
            >
              Masuk Ulang Google
            </button>
          </div>
        </div>
      )}

      {/* Search & Filter */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari nama berkas atau folder di Google Drive..."
            className="w-full pl-10 pr-4 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-600"
          />
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
            {[
              { key: 'all', label: 'Semua' },
              { key: 'folder', label: 'Folder' },
              { key: 'docs', label: 'Dokumen & Excel' },
              { key: 'media', label: 'PDF & Gambar' },
            ].map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() =>
                  setMimeFilter(tab.key as 'all' | 'folder' | 'docs' | 'media')
                }
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                  mimeFilter === tab.key
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={fetchFiles}
            disabled={isLoading}
            aria-label="Muat ulang daftar Google Drive"
            className="p-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 cursor-pointer"
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Files Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[860px]">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                <th className="py-3 px-4">Nama Berkas / Folder</th>
                <th className="py-3 px-4">Jenis</th>
                <th className="py-3 px-4 text-right">Ukuran</th>
                <th className="py-3 px-4">Diubah Terakhir</th>
                <th className="py-3 px-4 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {isLoading ? (
                Array.from({ length: 5 }).map((_, idx) => (
                  <tr key={idx} className="animate-pulse">
                    <td className="py-3.5 px-4">
                      <div className="h-4 w-56 bg-slate-200 rounded" />
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="h-4 w-24 bg-slate-100 rounded" />
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <div className="h-4 w-16 bg-slate-100 rounded ml-auto" />
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="h-4 w-32 bg-slate-100 rounded" />
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <div className="h-4 w-28 bg-slate-100 rounded ml-auto" />
                    </td>
                  </tr>
                ))
              ) : files.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-12 text-center text-slate-500">
                    Tidak ada berkas yang ditemukan pada Google Drive untuk filter ini.
                  </td>
                </tr>
              ) : (
                files.map((file) => {
                  const isFolder =
                    file.mimeType === 'application/vnd.google-apps.folder';
                  return (
                    <tr key={file.id} className="hover:bg-slate-50/80">
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2.5">
                          {isFolder ? (
                            <Folder className="w-4 h-4 text-sky-700 shrink-0" />
                          ) : (
                            <File className="w-4 h-4 text-slate-400 shrink-0" />
                          )}
                          <span className="font-semibold text-slate-900 truncate max-w-md">
                            {file.name}
                          </span>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-600">
                        {formatMimeLabel(file.mimeType)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-xs text-slate-600">
                        {formatBytes(file.size)}
                      </td>
                      <td className="py-3 px-4 font-mono tabular-nums text-xs text-slate-500 whitespace-nowrap">
                        {file.modifiedTime
                          ? new Date(file.modifiedTime).toLocaleString('id-ID')
                          : '-'}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="inline-flex items-center gap-1">
                          {file.webViewLink && (
                            <a
                              href={file.webViewLink}
                              target="_blank"
                              rel="noopener noreferrer"
                              title="Buka di Google Drive"
                              className="p-1.5 rounded-md text-slate-500 hover:text-sky-700 hover:bg-sky-50"
                            >
                              <ExternalLink className="w-4 h-4" />
                            </a>
                          )}
                          <button
                            type="button"
                            onClick={() => handleOpenActivity(file)}
                            title="Riwayat aktivitas berkas"
                            className="p-1.5 rounded-md text-slate-500 hover:text-sky-700 hover:bg-sky-50 cursor-pointer"
                          >
                            <History className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setConfirmAction({
                                type: 'rename',
                                file,
                                nextName: file.name,
                              })
                            }
                            title="Ubah nama berkas"
                            className="p-1.5 rounded-md text-slate-500 hover:text-sky-700 hover:bg-sky-50 cursor-pointer"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setConfirmAction({ type: 'trash', file })
                            }
                            title="Pindahkan ke Sampah"
                            className="p-1.5 rounded-md text-slate-500 hover:text-amber-700 hover:bg-amber-50 cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create Folder Modal */}
      {folderModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50">
          <div className="bg-white rounded-2xl border border-slate-200 w-full max-w-md shadow-xl">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
              <h3 className="text-base font-bold text-slate-900">Buat Folder Google Drive</h3>
              <button
                type="button"
                onClick={() => setFolderModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleCreateFolder} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Nama Folder *
                </label>
                <input
                  type="text"
                  value={newFolderName}
                  onChange={(e) => setNewFolderName(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setFolderModalOpen(false)}
                  className="px-4 py-2 rounded-lg border border-slate-300 text-sm font-medium text-slate-700 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isMutating}
                  className="px-4 py-2 rounded-lg bg-[#0B2545] text-white text-sm font-semibold cursor-pointer"
                >
                  {isMutating ? 'Menyimpan...' : 'Buat Folder'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Explicit Confirmation Modal for Mutating/Destructive Drive Operations */}
      {confirmAction && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50">
          <div className="bg-white rounded-2xl border border-slate-200 w-full max-w-md shadow-xl p-6 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <h3 className="text-base font-bold text-slate-900">
                {confirmAction.type === 'rename'
                  ? 'Konfirmasi Ubah Nama Berkas'
                  : confirmAction.type === 'trash'
                    ? 'Pindahkan ke Sampah Google Drive?'
                    : 'Hapus Permanen dari Google Drive?'}
              </h3>
              <button
                type="button"
                onClick={() => setConfirmAction(null)}
                className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {confirmAction.type === 'rename' ? (
              <div className="space-y-3">
                <p className="text-xs text-slate-600">
                  Anda akan mengubah nama berkas Google Drive:{' '}
                  <strong className="text-slate-900">{confirmAction.file.name}</strong>
                </p>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Nama Baru
                  </label>
                  <input
                    type="text"
                    value={confirmAction.nextName}
                    onChange={(e) =>
                      setConfirmAction({
                        ...confirmAction,
                        nextName: e.target.value,
                      })
                    }
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
              </div>
            ) : (
              <div className="space-y-2 text-sm text-slate-600">
                <p>
                  Tindakan ini akan memengaruhi berkas{' '}
                  <strong className="text-slate-900">
                    "{confirmAction.file.name}"
                  </strong>{' '}
                  di akun Google Drive Anda.
                </p>
                {confirmAction.type === 'trash' && (
                  <button
                    type="button"
                    onClick={() =>
                      setConfirmAction({
                        type: 'delete',
                        file: confirmAction.file,
                      })
                    }
                    className="text-xs text-red-700 underline cursor-pointer"
                  >
                    Atau pilih hapus permanen (tidak dapat dibatalkan)
                  </button>
                )}
              </div>
            )}

            <div className="pt-2 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setConfirmAction(null)}
                className="px-4 py-2 rounded-lg border border-slate-300 text-sm font-medium text-slate-700 cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={isMutating}
                onClick={handleExecuteConfirmedAction}
                className={`px-4 py-2 rounded-lg text-white text-sm font-semibold cursor-pointer ${
                  confirmAction.type === 'rename'
                    ? 'bg-[#0B2545] hover:bg-[#133563]'
                    : 'bg-red-600 hover:bg-red-700'
                }`}
              >
                {isMutating
                  ? 'Memproses...'
                  : confirmAction.type === 'rename'
                    ? 'Konfirmasi Ubah Nama'
                    : confirmAction.type === 'trash'
                      ? 'Konfirmasi Pindahkan'
                      : 'Konfirmasi Hapus Permanen'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Activity Modal */}
      {activityTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50">
          <div className="bg-white rounded-2xl border border-slate-200 w-full max-w-lg shadow-xl">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
              <div>
                <h3 className="text-base font-bold text-slate-900">Riwayat Aktivitas Berkas</h3>
                <p className="text-xs text-slate-500 truncate max-w-sm">
                  {activityTarget.name}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActivityTarget(null)}
                className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 max-h-80 overflow-y-auto">
              {isLoadingActivity ? (
                <p className="text-sm text-slate-500 py-6 text-center">
                  Memuat aktivitas dari Google Drive...
                </p>
              ) : activityItems.length === 0 ? (
                <p className="text-sm text-slate-500 py-6 text-center">
                  Tidak ada riwayat aktivitas yang tercatat pada berkas ini.
                </p>
              ) : (
                <div className="divide-y divide-slate-100">
                  {activityItems.map((act, idx) => (
                    <div key={idx} className="py-3 flex items-center justify-between gap-4 text-xs">
                      <div>
                        <p className="font-semibold text-slate-900">{act.actionLabel}</p>
                        <p className="text-slate-500 mt-0.5">{act.actorLabel}</p>
                      </div>
                      <span className="font-mono text-slate-500 shrink-0">
                        {act.timestamp}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
