import React, { useMemo, useRef, useState } from 'react';
import { QRCodeCanvas } from 'qrcode.react';
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  Info,
  Printer,
  QrCode,
  X,
} from 'lucide-react';
import { SchoolSettings } from '../types';
import { SchoolLogo } from './SchoolLogo';

interface PublicReportQrModalProps {
  open: boolean;
  settings: SchoolSettings;
  onClose: () => void;
  onOpenPublicForm?: () => void;
  onNotify: (type: 'success' | 'error' | 'info', title: string, desc?: string) => void;
}

export function buildPublicReportUrl(): string {
  const { origin, pathname } = window.location;
  const cleanPath = pathname.endsWith('/') ? pathname : pathname;
  return `${origin}${cleanPath}?mode=lapor`;
}

export const PublicReportQrModal: React.FC<PublicReportQrModalProps> = ({
  open,
  settings,
  onClose,
  onOpenPublicForm,
  onNotify,
}) => {
  const [copied, setCopied] = useState(false);
  const qrWrapperRef = useRef<HTMLDivElement>(null);

  const reportUrl = useMemo(() => {
    if (typeof window === 'undefined') return '';
    return buildPublicReportUrl();
  }, [open]);

  if (!open) return null;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(reportUrl);
      setCopied(true);
      onNotify('success', 'Link disalin', 'Link formulir laporan publik siap dibagikan.');
      setTimeout(() => setCopied(false), 2500);
    } catch {
      const input = document.createElement('input');
      input.value = reportUrl;
      document.body.appendChild(input);
      input.select();
      document.execCommand('copy');
      document.body.removeChild(input);
      setCopied(true);
      onNotify('success', 'Link disalin', 'Link formulir laporan publik siap dibagikan.');
      setTimeout(() => setCopied(false), 2500);
    }
  };

  const handleDownloadPng = () => {
    const sourceCanvas = qrWrapperRef.current?.querySelector('canvas');
    if (!sourceCanvas) {
      onNotify('error', 'Gagal mengunduh QR', 'Kanvas QR belum siap.');
      return;
    }

    const poster = document.createElement('canvas');
    const width = 900;
    const height = 1140;
    poster.width = width;
    poster.height = height;
    const ctx = poster.getContext('2d');
    if (!ctx) return;

    // Background
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, width, height);

    // Header band
    ctx.fillStyle = '#0B2545';
    ctx.fillRect(0, 0, width, 210);

    // Outer frame
    ctx.strokeStyle = '#E2E8F0';
    ctx.lineWidth = 4;
    ctx.strokeRect(2, 2, width - 4, height - 4);

    // Header text
    ctx.fillStyle = '#7DD3FC';
    ctx.font = '600 22px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('SPENTA DISCIPLINE', width / 2, 74);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = '700 36px system-ui, -apple-system, sans-serif';
    ctx.fillText(settings.schoolName.toUpperCase(), width / 2, 126);

    ctx.fillStyle = '#CBD5E1';
    ctx.font = '400 20px system-ui, -apple-system, sans-serif';
    ctx.fillText(settings.address, width / 2, 168);

    // Title
    ctx.fillStyle = '#0F172A';
    ctx.font = '700 32px system-ui, -apple-system, sans-serif';
    ctx.fillText('SCAN UNTUK LAPOR PELANGGARAN', width / 2, 290);

    ctx.fillStyle = '#475569';
    ctx.font = '400 22px system-ui, -apple-system, sans-serif';
    ctx.fillText(
      'Isi laporan langsung tanpa perlu masuk ke aplikasi web',
      width / 2,
      332
    );

    // QR frame
    const qrBoxSize = 540;
    const qrBoxX = (width - qrBoxSize) / 2;
    const qrBoxY = 380;
    ctx.fillStyle = '#F8FAFC';
    ctx.fillRect(qrBoxX, qrBoxY, qrBoxSize, qrBoxSize);
    ctx.strokeStyle = '#CBD5E1';
    ctx.lineWidth = 3;
    ctx.strokeRect(qrBoxX, qrBoxY, qrBoxSize, qrBoxSize);

    const qrDrawSize = 480;
    ctx.drawImage(
      sourceCanvas,
      qrBoxX + (qrBoxSize - qrDrawSize) / 2,
      qrBoxY + (qrBoxSize - qrDrawSize) / 2,
      qrDrawSize,
      qrDrawSize
    );

    // URL footer
    ctx.fillStyle = '#0B2545';
    ctx.font = '600 18px ui-monospace, SFMono-Regular, monospace';
    const displayUrl =
      reportUrl.length > 68 ? `${reportUrl.slice(0, 65)}...` : reportUrl;
    ctx.fillText(displayUrl, width / 2, 990);

    ctx.fillStyle = '#64748B';
    ctx.font = '400 19px system-ui, -apple-system, sans-serif';
    ctx.fillText(
      'Laporan masuk ke antrean Verifikasi Pelanggaran sebelum poin aktif.',
      width / 2,
      1048
    );

    const link = document.createElement('a');
    link.download = 'QR_Input_Pelanggaran_SPENTA.png';
    link.href = poster.toDataURL('image/png');
    link.click();

    onNotify('success', 'QR Code diunduh', 'Berkas QR_Input_Pelanggaran_SPENTA.png tersimpan.');
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/55">
      <div className="bg-white rounded-2xl border border-slate-200 w-full max-w-lg max-h-[92vh] overflow-y-auto shadow-2xl">
        {/* Modal Header (no-print) */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 no-print">
          <div className="flex items-center gap-2.5">
            <QrCode className="w-5 h-5 text-[#0B2545]" />
            <div>
              <h3 className="text-base font-bold text-slate-900">
                Link &amp; QR Code Input Pelanggaran
              </h3>
              <p className="text-xs text-slate-500">
                Siapapun dapat melapor tanpa perlu login ke aplikasi
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup jendela QR Code"
            className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Printable Poster Body */}
        <div className="p-6 space-y-5">
          <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-6 flex flex-col items-center text-center space-y-4">
            <div className="flex items-center gap-3">
              <SchoolLogo size={44} variant="navy" />
              <div className="text-left">
                <p className="text-[11px] font-semibold text-sky-700 tracking-wide">
                  SPENTA DISCIPLINE
                </p>
                <p className="text-sm font-bold text-slate-900">
                  {settings.schoolName}
                </p>
              </div>
            </div>

            <div>
              <h4 className="text-base font-bold text-slate-900">
                Scan untuk Melaporkan Pelanggaran
              </h4>
              <p className="text-xs text-slate-500 mt-0.5">
                Formulir terintegrasi langsung ke antrean Verifikasi Pelanggaran
              </p>
            </div>

            <div
              ref={qrWrapperRef}
              className="p-4 bg-white rounded-2xl border border-slate-200 shadow-sm inline-flex items-center justify-center"
            >
              <QRCodeCanvas
                value={reportUrl}
                size={216}
                level="H"
                marginSize={1}
                fgColor="#0B2545"
                bgColor="#FFFFFF"
              />
            </div>

            <p className="text-[11px] font-mono text-slate-600 break-all max-w-full px-2">
              {reportUrl}
            </p>
          </div>

          {/* Copyable URL Field */}
          <div className="space-y-2 no-print">
            <label className="block text-xs font-semibold text-slate-700">
              Link Khusus Input Pelanggaran Publik
            </label>
            <div className="flex items-stretch gap-2">
              <input
                type="text"
                readOnly
                value={reportUrl}
                onFocus={(e) => e.currentTarget.select()}
                className="flex-1 min-w-0 px-3 py-2 text-xs font-mono border border-slate-300 rounded-lg bg-slate-50 text-slate-800"
              />
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0B2545] hover:bg-[#133563] text-white text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
              >
                {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                <span>{copied ? 'Disalin' : 'Salin Link'}</span>
              </button>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 no-print">
            <button
              type="button"
              onClick={handleDownloadPng}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-xs font-semibold cursor-pointer"
            >
              <Download className="w-4 h-4 text-sky-700" />
              <span>Unduh PNG</span>
            </button>
            <button
              type="button"
              onClick={handlePrint}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-xs font-semibold cursor-pointer"
            >
              <Printer className="w-4 h-4 text-slate-600" />
              <span>Cetak Poster</span>
            </button>
            {onOpenPublicForm && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenPublicForm();
                }}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold cursor-pointer"
              >
                <ExternalLink className="w-4 h-4" />
                <span>Buka Form</span>
              </button>
            )}
          </div>

          {/* Helpful note */}
          <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-sky-50 border border-sky-200 text-xs text-sky-950 no-print">
            <Info className="w-4 h-4 text-sky-700 shrink-0 mt-0.5" />
            <p className="leading-relaxed">
              Laporan dari link/QR ini otomatis masuk ke menu <strong>Verifikasi Pelanggaran</strong> dengan status <em>Menunggu Verifikasi</em>. Pada mode penyimpanan lokal (Tahap 1), sinkronisasi otomatis berlangsung pada peramban yang sama; untuk pengiriman lintas perangkat (HP ke komputer Admin), hubungkan ke database cloud pada tahap berikutnya.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
