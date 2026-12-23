import { useEffect, useState, type FC, type FormEvent } from 'react';
import QRCode from 'qrcode';
import { Check, Copy, RefreshCw, Smartphone, X } from 'lucide-react';
import { PhoneRemoteView, type RemoteCommand, type RemotePayload } from './PhoneRemoteView';

interface QrRemoteOverlayProps {
  code: string;
  phoneConnected: boolean;
  onSetCustomCode: (raw: string) => { ok: boolean; error?: string };
  onRegenerate: () => void;
  onLocalCommand: (cmd: RemoteCommand, payload?: RemotePayload) => void;
  onNotify: (msg: string) => void;
  onClose: () => void;
}

export const QrRemoteOverlay: FC<QrRemoteOverlayProps> = ({
  code,
  phoneConnected,
  onSetCustomCode,
  onRegenerate,
  onLocalCommand,
  onNotify,
  onClose,
}) => {
  const [qrUrl, setQrUrl] = useState<string>('');
  const [draftCode, setDraftCode] = useState<string>(code);
  const [codeError, setCodeError] = useState<string>('');
  const [showSimulator, setShowSimulator] = useState(false);

  useEffect(() => {
    setDraftCode(code);
  }, [code]);

  const remoteLink = `${window.location.origin}/r/${encodeURIComponent(code)}`;

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(remoteLink, {
      width: 360,
      margin: 4,
      color: {
        dark: '#000000',
        light: '#ffffff',
      },
      errorCorrectionLevel: 'L',
    })
      .then((url) => {
        if (active) setQrUrl(url);
      })
      .catch(() => {
        if (active) setQrUrl('');
      });

    return () => {
      active = false;
    };
  }, [remoteLink]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target?.tagName === 'INPUT') {
        if (e.key === 'Escape') {
          e.preventDefault();
          onClose();
        }
        return;
      }
      if (e.key === 'Escape' || e.key === 'Backspace') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const handleSaveCustomCode = (e: FormEvent) => {
    e.preventDefault();
    const result = onSetCustomCode(draftCode);
    if (!result.ok) {
      setCodeError(result.error || 'اكتب 3 إلى 16 حرفاً أو رقماً بالإنجليزية (مثل ry666)');
      return;
    }
    setCodeError('');
  };

  const copyLink = () => {
    navigator.clipboard?.writeText(remoteLink).catch(() => {});
    onNotify('تم نسخ رابط ريموت الجوال');
  };

  const copyCodeOnly = () => {
    navigator.clipboard?.writeText(code).catch(() => {});
    onNotify(`تم نسخ رمز الربط: ${code}`);
  };

  return (
    <div
      dir="rtl"
      role="dialog"
      aria-modal="true"
      aria-label="ريموت الجوال"
      className="fixed inset-0 z-[70] bg-black/75 flex items-center justify-center p-4 sm:p-8 animate-tvxa-fade"
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl max-h-[92vh] overflow-y-auto rounded-3xl bg-[#0e1528] border border-white/[0.15] p-6 sm:p-8 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-4 pb-5 border-b border-white/[0.08]">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-[#ffb02e]/15 text-[#ffb02e] flex items-center justify-center shrink-0">
              <Smartphone className="w-6 h-6" aria-hidden="true" />
            </div>
            <div>
              <h2 className="text-xl font-extrabold text-white">
                ريموت الجوال (كود خاص أو QR)
              </h2>
              <p className="text-xs text-[#9eb0cf] mt-0.5">
                اكتب اسماً أو رمزاً سهلاً مثل <span dir="ltr" className="text-white font-bold">ry666</span> وأدخله من صفحة الريموت على جوالك
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="w-10 h-10 rounded-xl bg-white/[0.08] hover:bg-white/[0.16] flex items-center justify-center text-white cursor-pointer"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* Body */}
        <div
          className={`grid gap-6 pt-6 ${
            showSimulator ? 'md:grid-cols-[1fr_320px]' : 'md:grid-cols-[248px_1fr]'
          } items-start`}
        >
          {!showSimulator ? (
            <>
              {/* QR Code card */}
              <div className="mx-auto flex flex-col items-center">
                <div className="p-2 rounded-2xl bg-white shadow-xl">
                  {qrUrl ? (
                    <img
                      src={qrUrl}
                      alt="كود QR للتحكم من الجوال"
                      className="w-56 h-56 block"
                      style={{ imageRendering: 'pixelated' }}
                    />
                  ) : (
                    <div className="w-56 h-56 flex items-center justify-center text-xs text-black font-bold">
                      جاري توليد الكود...
                    </div>
                  )}
                </div>
                <button
                  type="button"
                  onClick={copyCodeOnly}
                  className="mt-3 inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-white/[0.07] hover:bg-white/[0.14] text-xs font-bold text-[#9eb0cf] cursor-pointer"
                >
                  <span>الرمز الحالي:</span>
                  <span dir="ltr" className="text-white tracking-widest">
                    {code}
                  </span>
                  <Copy className="w-3.5 h-3.5 text-[#ffb02e]" aria-hidden="true" />
                </button>
              </div>

              {/* Custom Code & actions */}
              <div className="space-y-4">
                <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-bold bg-white/[0.06] border border-white/[0.1]">
                  <span
                    className={`w-2 h-2 rounded-full ${
                      phoneConnected ? 'bg-emerald-400' : 'bg-[#ffb02e]'
                    }`}
                    aria-hidden="true"
                  />
                  <span className="text-white">
                    {phoneConnected ? 'جوال متصل الآن' : 'في انتظار الاتصال من جوالك'}
                  </span>
                </div>

                {/* Custom memorable pairing code form */}
                <form
                  onSubmit={handleSaveCustomCode}
                  className="rounded-2xl bg-white/[0.04] border border-white/[0.1] p-4 space-y-2.5"
                >
                  <label
                    htmlFor="custom-remote-code"
                    className="block text-xs font-bold text-[#cbd5e1]"
                  >
                    اختر كوداً أو اسماً للتلفاز (مثل: <span dir="ltr" className="text-[#ffb02e]">ry666</span>)
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      id="custom-remote-code"
                      dir="ltr"
                      type="text"
                      value={draftCode}
                      onChange={(e) => {
                        setDraftCode(e.target.value);
                        if (codeError) setCodeError('');
                      }}
                      placeholder="ry666"
                      maxLength={16}
                      autoComplete="off"
                      className="flex-1 min-w-0 px-3.5 py-2.5 rounded-xl bg-black/40 border border-white/[0.16] text-white text-sm font-bold tracking-wider uppercase outline-none focus:border-[#ffb02e]"
                    />
                    <button
                      type="submit"
                      className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#ffb02e] text-[#0a0e1a] text-xs font-extrabold whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Check className="w-4 h-4" aria-hidden="true" />
                      <span>حفظ الكود</span>
                    </button>
                  </div>
                  {codeError && (
                    <p className="text-[11px] font-bold text-red-300">{codeError}</p>
                  )}
                </form>

                {/* Copy link */}
                <div className="flex items-center justify-between gap-2 rounded-xl bg-black/35 border border-white/[0.1] px-3.5 py-2.5">
                  <span dir="ltr" className="text-xs font-mono text-[#ffb02e] truncate">
                    {remoteLink}
                  </span>
                  <button
                    type="button"
                    onClick={copyLink}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/[0.1] hover:bg-white/[0.18] text-xs font-bold text-white shrink-0 cursor-pointer"
                  >
                    <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>نسخ</span>
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={onRegenerate}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/[0.08] hover:bg-white/[0.16] text-xs font-bold text-white cursor-pointer"
                  >
                    <RefreshCw className="w-4 h-4" aria-hidden="true" />
                    <span>رمز عشوائي</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setShowSimulator(true)}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white text-[#0a0e1a] text-xs font-extrabold cursor-pointer"
                  >
                    <Smartphone className="w-4 h-4" aria-hidden="true" />
                    <span>تجربة الريموت هنا</span>
                  </button>
                </div>
              </div>
            </>
          ) : (
            <>
              <div className="space-y-4">
                <div className="rounded-2xl bg-white/[0.05] border border-white/[0.1] p-4 space-y-2">
                  <p className="text-xs text-[#9eb0cf]">الرمز النشط للربط:</p>
                  <p dir="ltr" className="text-2xl font-extrabold text-[#ffb02e] tracking-widest">
                    {code}
                  </p>
                  <p className="text-xs text-[#cbd5e1] leading-relaxed">
                    من جوالك افتح رابط الريموت واكتب نفس الكود أعلاه وسيتم ربطه مباشرةً بواجهة XA TV.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowSimulator(false)}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white/[0.08] hover:bg-white/[0.16] text-xs font-bold text-white cursor-pointer"
                >
                  تغيير الكود أو عرض QR
                </button>
              </div>

              <PhoneRemoteView initialCode={code} onLocalCommand={onLocalCommand} embedded />
            </>
          )}
        </div>
      </div>
    </div>
  );
};
