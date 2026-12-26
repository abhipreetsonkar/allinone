"use client";

import { FileIcon, Trash2, UploadCloud } from "lucide-react";
import { useRef, useState, type DragEvent } from "react";

interface UploadZoneProps {
  files: File[];
  onFilesChange: (files: File[]) => void;
  multiple?: boolean;
  maxFiles?: number;
  maxSizeMb?: number;
  accept?: string;
  label: string;
  sublabel: string;
  removeLabel?: string;
  onError?: (message: string) => void;
}

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function UploadZone({
  files,
  onFilesChange,
  multiple = true,
  maxFiles = 10,
  maxSizeMb = 50,
  accept,
  label,
  sublabel,
  removeLabel = "Remove",
  onError,
}: UploadZoneProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  function addIncomingFiles(incoming: FileList | null) {
    if (!incoming || incoming.length === 0) return;

    const maxBytes = maxSizeMb * 1024 * 1024;
    const accepted: File[] = multiple ? [...files] : [];

    for (const file of Array.from(incoming)) {
      if (file.size > maxBytes) {
        onError?.(`"${file.name}" exceeds the ${maxSizeMb} MB limit.`);
        continue;
      }
      if (multiple && accepted.length >= maxFiles) {
        onError?.(`Maximum ${maxFiles} files allowed at once.`);
        break;
      }
      accepted.push(file);
    }

    onFilesChange(multiple ? accepted : accepted.slice(0, 1));
  }

  function handleDrop(e: DragEvent<HTMLDivElement>) {
    e.preventDefault();
    setIsDragging(false);
    addIncomingFiles(e.dataTransfer.files);
  }

  function removeAt(idx: number) {
    onFilesChange(files.filter((_, i) => i !== idx));
  }

  return (
    <div className="space-y-4">
      <div
        role="button"
        tabIndex={0}
        onClick={() => inputRef.current?.click()}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            inputRef.current?.click();
          }
        }}
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        className={`flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-10 text-center transition-colors ${
          isDragging
            ? "border-sky-500 bg-sky-50 dark:border-sky-400 dark:bg-sky-950/30"
            : "border-slate-300 bg-slate-50/70 hover:border-sky-400 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900/40 dark:hover:border-sky-600"
        }`}
      >
        <input
          ref={inputRef}
          type="file"
          className="hidden"
          multiple={multiple}
          accept={accept}
          onChange={(e) => {
            addIncomingFiles(e.target.files);
            e.target.value = "";
          }}
        />
        <span className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-white text-sky-700 shadow-sm dark:bg-slate-800 dark:text-sky-300">
          <UploadCloud className="h-6 w-6" />
        </span>
        <p className="mt-4 text-sm font-semibold text-slate-900 dark:text-white sm:text-base">
          {label}
        </p>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          {sublabel}
        </p>
      </div>

      {files.length > 0 && (
        <ul className="divide-y divide-slate-200 overflow-hidden rounded-xl border border-slate-200 bg-white dark:divide-slate-800 dark:border-slate-800 dark:bg-[#111c30]">
          {files.map((file, idx) => (
            <li
              key={`${file.name}-${file.size}-${idx}`}
              className="flex items-center justify-between gap-3 px-4 py-3"
            >
              <div className="flex min-w-0 items-center gap-3">
                <FileIcon className="h-4 w-4 shrink-0 text-sky-600 dark:text-sky-400" />
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-slate-900 dark:text-white">
                    {file.name}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {formatSize(file.size)} · {file.type || "unknown"}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => removeAt(idx)}
                aria-label={removeLabel}
                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-500 hover:bg-red-50 hover:text-red-700 dark:hover:bg-red-950/40 dark:hover:text-red-300"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
