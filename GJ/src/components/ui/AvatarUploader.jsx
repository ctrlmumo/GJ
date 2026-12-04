/* Choose avatar style and import png images from device */

import React, { useRef, useState } from 'react';
import { ImagePlus, Trash2 } from 'lucide-react';
import { AVATAR_SPEC, STATUS_OPTIONS } from '../../data/seedData';
import { normalizeAvatarPng } from '../../services';

export function AvatarUploader({ styleId, avatarsForStyle = {}, onChangeAvatar, onRemoveAvatar }) {
  const [busySlot, setBusySlot] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const inputRefs = useRef({});

  const handleFileSelect = async (statusId, file) => {
    if (!file) return;
    setErrorMsg('');
    setBusySlot(statusId);
    try {
      const normalized = await normalizeAvatarPng(file, AVATAR_SPEC.width);
      onChangeAvatar(styleId, statusId, normalized.dataUrl);
    } catch (err) {
      setErrorMsg(err?.message || 'Could not import PNG.');
    } finally {
      setBusySlot('');
      if (inputRefs.current[statusId]) {
        inputRefs.current[statusId].value = '';
      }
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-medium text-[#5C5852]">
          Status PNGs ({AVATAR_SPEC.width} &times; {AVATAR_SPEC.height} PNG)
        </p>
        <span className="text-[11px] text-[#5C5852]">Files or Gallery</span>
      </div>

      {errorMsg ? (
        <p className="text-xs text-red-600 bg-red-50 border border-red-200 rounded-xl px-3 py-2">
          {errorMsg}
        </p>
      ) : null}

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
        {STATUS_OPTIONS.map((st) => {
          const pngUrl = avatarsForStyle[st.id];
          const isProcessing = busySlot === st.id;

          return (
            <div
              key={st.id}
              className="rounded-2xl border border-black/12 bg-[#FAF8F5] p-2.5 flex flex-col items-center text-center gap-2"
            >
              <div className="w-16 h-16 rounded-2xl bg-white border border-black/10 overflow-hidden flex items-center justify-center">
                {pngUrl ? (
                  <img
                    src={pngUrl}
                    alt={`${st.label} 421x421 avatar`}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <span className="text-2xl" aria-hidden="true">
                    {st.emoji}
                  </span>
                )}
              </div>

              <p className="text-xs font-semibold text-[#0A0A0A] leading-tight line-clamp-1">
                {st.label}
              </p>

              <input
                ref={(el) => {
                  inputRefs.current[st.id] = el;
                }}
                type="file"
                accept="image/png,image/*"
                className="hidden"
                onChange={(e) => handleFileSelect(st.id, e.target.files?.[0])}
              />

              <div className="w-full flex items-center gap-1">
                <button
                  type="button"
                  disabled={isProcessing}
                  onClick={() => inputRefs.current[st.id]?.click()}
                  className="flex-1 py-1.5 px-2 rounded-xl bg-[#0A0A0A] hover:bg-black/85 text-white text-[11px] font-medium flex items-center justify-center gap-1 transition cursor-pointer"
                >
                  <ImagePlus className="w-3 h-3 shrink-0" />
                  <span>{isProcessing ? 'Sizing...' : pngUrl ? 'Replace' : 'Import'}</span>
                </button>

                {pngUrl ? (
                  <button
                    type="button"
                    onClick={() => onRemoveAvatar(styleId, st.id)}
                    title="Remove custom PNG"
                    className="p-1.5 rounded-xl bg-white hover:bg-red-50 text-[#5C5852] hover:text-red-600 border border-black/10 transition cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                ) : null}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}