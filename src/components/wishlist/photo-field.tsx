"use client";

import { useEffect, useId, useState } from "react";
import { Icon } from "@/components/icon";

/** Optional photo picker with a preview. The File is kept in the form via the input's `name`. */
export function PhotoField({
  name,
  accept,
  maxBytes,
  onError,
}: {
  name: string;
  accept: string;
  maxBytes: number;
  onError: (message: string | null) => void;
}) {
  const id = useId();
  const [preview, setPreview] = useState<string | null>(null);
  useEffect(() => () => {
    if (preview) URL.revokeObjectURL(preview);
  }, [preview]);

  return (
    <div className="flex items-center gap-3">
      <label
        htmlFor={id}
        className="pressable relative inline-flex size-20 shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-xl bg-fill text-ink-2 focus-within:ring-2 focus-within:ring-focus"
      >
        {preview ? (
          // eslint-disable-next-line @next/next/no-img-element -- local object URL preview
          <img src={preview} alt="" className="size-full object-cover" />
        ) : (
          <Icon name="photo" className="size-7" />
        )}
        <input
          id={id}
          type="file"
          name={name}
          accept={accept}
          className="absolute inset-0 cursor-pointer opacity-0"
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (file && file.size > maxBytes) {
              event.target.value = "";
              setPreview(null);
              onError(`That photo is over ${Math.round(maxBytes / 1024 / 1024)} MB. Choose a smaller one.`);
              return;
            }
            onError(null);
            setPreview(file ? URL.createObjectURL(file) : null);
          }}
        />
      </label>
      <div className="flex flex-col text-subhead">
        <span className="font-semibold text-ink">{preview ? "Photo added" : "Add a photo"}</span>
        <span className="text-ink-2">{preview ? "Tap the picture to change it." : "Optional. Helps them find the right one."}</span>
      </div>
    </div>
  );
}
