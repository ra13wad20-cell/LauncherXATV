import { useRef, useState, type ChangeEvent, type FC } from 'react';
import {
  ArrowRight,
  Folder,
  FileText,
  Film,
  Music,
  Image as ImageIcon,
  Smartphone,
  HardDrive,
  Upload,
  Trash2,
  Sparkles,
} from 'lucide-react';

interface VirtualEntry {
  id: string;
  name: string;
  type: 'folder' | 'apk' | 'video' | 'audio' | 'image' | 'file' | 'junk';
  size?: string;
  sizeMB?: number;
  children?: VirtualEntry[];
}

const INITIAL_STORAGE_TREE: VirtualEntry[] = [
  {
    id: 'downloads',
    name: 'التنزيلات (Download)',
    type: 'folder',
    children: [
      { id: 'd-apk-1', name: 'XA_TV_Launcher_v1.0.apk', type: 'apk', size: '4.2 MB', sizeMB: 4.2 },
      { id: 'd-tmp-1', name: 'update_cache.tmp', type: 'junk', size: '38.4 MB', sizeMB: 38.4 },
    ],
  },
  { id: 'tmp-log', name: 'system_old.log', type: 'junk', size: '12.6 MB', sizeMB: 12.6 },
  { id: 'tmp-cache', name: 'thumbs_temp.cache', type: 'junk', size: '24.0 MB', sizeMB: 24.0 },
  { id: 'movies', name: 'الفيديو (Movies)', type: 'folder', children: [] },
  { id: 'music', name: 'الموسيقى (Music)', type: 'folder', children: [] },
  { id: 'pictures', name: 'الصور (Pictures)', type: 'folder', children: [] },
  { id: 'usb', name: 'ذاكرة USB الخارجية', type: 'folder', children: [] },
];

const JUNK_EXTS = ['tmp', 'temp', 'log', 'cache', 'bak', 'old'];

interface FileManagerOverlayProps {
  onClose: () => void;
  onNotify: (msg: string) => void;
}

function getEntryIcon(type: VirtualEntry['type']) {
  switch (type) {
    case 'folder':
      return <Folder className="w-5 h-5 text-[#ffb02e] shrink-0" aria-hidden="true" />;
    case 'apk':
      return <Smartphone className="w-5 h-5 text-[#38d39f] shrink-0" aria-hidden="true" />;
    case 'video':
      return <Film className="w-5 h-5 text-[#7cb6ff] shrink-0" aria-hidden="true" />;
    case 'audio':
      return <Music className="w-5 h-5 text-[#ff8a4c] shrink-0" aria-hidden="true" />;
    case 'image':
      return <ImageIcon className="w-5 h-5 text-[#a988e6] shrink-0" aria-hidden="true" />;
    case 'junk':
      return <Trash2 className="w-5 h-5 text-[#ef4444] shrink-0" aria-hidden="true" />;
    default:
      return <FileText className="w-5 h-5 text-[#9eb0cf] shrink-0" aria-hidden="true" />;
  }
}

function removeEntryById(list: VirtualEntry[], id: string): VirtualEntry[] {
  return list
    .filter((entry) => entry.id !== id)
    .map((entry) =>
      entry.children ? { ...entry, children: removeEntryById(entry.children, id) } : entry,
    );
}

function stripJunkEntries(list: VirtualEntry[]): {
  cleaned: VirtualEntry[];
  count: number;
  freedMB: number;
} {
  let count = 0;
  let freedMB = 0;
  const cleaned: VirtualEntry[] = [];

  for (const item of list) {
    if (item.type === 'junk') {
      count += 1;
      freedMB += item.sizeMB ?? 0;
      continue;
    }
    if (item.children) {
      const sub = stripJunkEntries(item.children);
      count += sub.count;
      freedMB += sub.freedMB;
      cleaned.push({ ...item, children: sub.cleaned });
    } else {
      cleaned.push(item);
    }
  }
  return { cleaned, count, freedMB };
}

function findFolderById(list: VirtualEntry[], id: string): VirtualEntry | undefined {
  for (const item of list) {
    if (item.id === id) return item;
    if (item.children) {
      const found = findFolderById(item.children, id);
      if (found) return found;
    }
  }
  return undefined;
}

export const FileManagerOverlay: FC<FileManagerOverlayProps> = ({ onClose, onNotify }) => {
  const [tree, setTree] = useState<VirtualEntry[]>(INITIAL_STORAGE_TREE);
  const [pathIds, setPathIds] = useState<string[]>([]);
  const [pendingDelete, setPendingDelete] = useState<VirtualEntry | null>(null);
  const [statusBanner, setStatusBanner] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const currentFolder =
    pathIds.length > 0 ? findFolderById(tree, pathIds[pathIds.length - 1]) : undefined;
  const entries = currentFolder ? currentFolder.children ?? [] : tree;

  const handleBack = () => {
    if (pendingDelete) {
      setPendingDelete(null);
    } else if (pathIds.length > 0) {
      setPathIds((prev) => prev.slice(0, -1));
    } else {
      onClose();
    }
  };

  const handleCleanJunk = () => {
    const result = stripJunkEntries(tree);
    setTree(result.cleaned);
    if (result.count > 0) {
      const msg = `تم تنظيف ${result.count} ملف غير مهم وتحرير ${result.freedMB.toFixed(1)} MB`;
      setStatusBanner(msg);
      onNotify(msg);
    } else {
      const msg = 'الجهاز نظيف — لا توجد ملفات مؤقتة زائدة';
      setStatusBanner(msg);
      onNotify(msg);
    }
  };

  const confirmDelete = () => {
    if (!pendingDelete) return;
    setTree((prev) => removeEntryById(prev, pendingDelete.id));
    const msg = `تم حذف «${pendingDelete.name}»`;
    setStatusBanner(msg);
    onNotify(msg);
    setPendingDelete(null);
  };

  const handlePickFiles = (e: ChangeEvent<HTMLInputElement>) => {
    const selected = Array.from(e.target.files ?? []);
    if (selected.length === 0) return;
    const mapped: VirtualEntry[] = selected.map((f, i) => {
      const ext = f.name.split('.').pop()?.toLowerCase() ?? '';
      let type: VirtualEntry['type'] = 'file';
      if (JUNK_EXTS.includes(ext)) type = 'junk';
      else if (ext === 'apk') type = 'apk';
      else if (['mp4', 'mkv', 'mov', 'avi'].includes(ext)) type = 'video';
      else if (['mp3', 'wav', 'm4a'].includes(ext)) type = 'audio';
      else if (['png', 'jpg', 'jpeg', 'webp'].includes(ext)) type = 'image';
      const mbNum = Number((f.size / (1024 * 1024)).toFixed(2));
      return {
        id: `local-${Date.now()}-${i}`,
        name: f.name,
        type,
        size: `${mbNum.toFixed(mbNum >= 1 ? 1 : 2)} MB`,
        sizeMB: mbNum,
      };
    });
    setTree((prev) => [...mapped, ...prev]);
    onNotify(`تمت إضافة ${mapped.length} ملف`);
    e.target.value = '';
  };

  return (
    <div
      dir="rtl"
      className="fixed inset-0 z-50 bg-[#0a0e1a] flex flex-col px-6 sm:px-12 py-8 overflow-hidden animate-tvxa-fade"
      role="dialog"
      aria-modal="true"
      aria-label="مدير الملفات"
    >
      <div className="w-full max-w-[1380px] mx-auto flex-1 flex flex-col min-h-0">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-white/[0.08] shrink-0">
          <div className="flex items-center gap-4 min-w-0">
            <button
              type="button"
              onClick={handleBack}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/[0.08] hover:bg-white/[0.15] text-sm font-bold text-white cursor-pointer tv-focus-ring shrink-0"
            >
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
              <span>رجوع</span>
            </button>
            <div className="min-w-0">
              <h1 className="text-2xl font-extrabold text-white truncate">مدير الملفات</h1>
              <p className="text-xs text-[#9eb0cf] truncate mt-0.5 flex items-center gap-1.5">
                <HardDrive className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>
                  {currentFolder ? `التخزين الداخلي / ${currentFolder.name}` : 'التخزين الداخلي للجهاز'}
                </span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={handleCleanJunk}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#ffb02e] text-[#0a0e1a] text-xs sm:text-sm font-bold cursor-pointer tv-focus-ring"
            >
              <Sparkles className="w-4 h-4" aria-hidden="true" />
              <span>تنظيف الملفات المؤقتة</span>
            </button>

            <input
              ref={fileInputRef}
              type="file"
              multiple
              onChange={handlePickFiles}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/[0.08] hover:bg-white/[0.15] text-white text-xs sm:text-sm font-bold cursor-pointer tv-focus-ring"
            >
              <Upload className="w-4 h-4" aria-hidden="true" />
              <span>تصفح من الجهاز</span>
            </button>
          </div>
        </div>

        {statusBanner && (
          <div className="mt-4 px-5 py-3 rounded-xl bg-[#ffb02e]/14 border border-[#ffb02e]/40 text-sm font-semibold text-white shrink-0">
            {statusBanner}
          </div>
        )}

        {/* File list */}
        <div className="flex-1 overflow-y-auto mt-5 rounded-2xl bg-[#12192b] border border-white/[0.08] p-4 space-y-2.5">
          {entries.length === 0 ? (
            <div className="h-full min-h-[260px] flex flex-col items-center justify-center text-[#9eb0cf] gap-3">
              <Folder className="w-12 h-12 opacity-60" aria-hidden="true" />
              <p className="text-base font-medium">هذا المجلد فارغ</p>
            </div>
          ) : (
            entries.map((entry) => (
              <div key={entry.id} className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    if (entry.type === 'folder') {
                      setPathIds((prev) => [...prev, entry.id]);
                    } else {
                      onNotify(`تم تحديد: ${entry.name}`);
                    }
                  }}
                  className="flex-1 min-w-0 px-5 py-3.5 rounded-xl bg-white/[0.04] hover:bg-white/[0.1] border border-white/[0.06] hover:border-white flex items-center justify-between gap-4 text-start transition-colors cursor-pointer tv-focus-ring"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    {getEntryIcon(entry.type)}
                    <span className="text-sm sm:text-base font-semibold text-white truncate">
                      {entry.name}
                    </span>
                  </div>
                  <span
                    className={`text-xs shrink-0 ${
                      entry.type === 'junk' ? 'text-[#ef4444] font-semibold' : 'text-[#9eb0cf]'
                    }`}
                  >
                    {entry.type === 'folder'
                      ? 'مجلد'
                      : entry.type === 'junk'
                        ? `مؤقت · ${entry.size ?? ''}`
                        : entry.size ?? ''}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setPendingDelete(entry)}
                  className="inline-flex items-center gap-1.5 px-4 py-3.5 rounded-xl bg-white/[0.04] hover:bg-[#ef4444]/20 border border-white/[0.06] hover:border-[#ef4444]/60 text-sm font-semibold text-white shrink-0 transition-colors cursor-pointer tv-focus-ring"
                  aria-label={`حذف ${entry.name}`}
                >
                  <Trash2 className="w-4 h-4 text-[#ef4444]" aria-hidden="true" />
                  <span>حذف</span>
                </button>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Delete confirmation modal */}
      {pendingDelete && (
        <div
          className="fixed inset-0 z-[60] bg-black/70 flex items-center justify-center p-5 animate-tvxa-fade"
          onClick={() => setPendingDelete(null)}
        >
          <div
            className="w-full max-w-md rounded-2xl bg-[#12192b] border border-white/[0.14] p-7 text-center space-y-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-12 h-12 rounded-2xl bg-[#ef4444]/16 text-[#ef4444] flex items-center justify-center mx-auto">
              <Trash2 className="w-6 h-6" aria-hidden="true" />
            </div>
            <h2 className="text-xl font-extrabold text-white">تأكيد الحذف</h2>
            <p className="text-sm text-[#9eb0cf]">
              هل تريد حذف «{pendingDelete.name}» نهائيًا؟
            </p>
            <div className="flex items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => setPendingDelete(null)}
                className="px-6 py-2.5 rounded-xl bg-white/[0.1] hover:bg-white/[0.18] text-sm font-bold text-white cursor-pointer tv-focus-ring"
              >
                إلغاء
              </button>
              <button
                type="button"
                onClick={confirmDelete}
                className="px-6 py-2.5 rounded-xl bg-[#ef4444] hover:brightness-110 text-sm font-bold text-white cursor-pointer tv-focus-ring"
              >
                حذف نهائي
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
