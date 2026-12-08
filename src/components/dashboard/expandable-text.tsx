"use client";

import { useState } from "react";

interface ExpandableTextProps {
  text: string;
  className?: string;
}

export function ExpandableText({ text, className = "" }: ExpandableTextProps) {
  const [expanded, setExpanded] = useState(false);

  return (
    <button
      type="button"
      aria-expanded={expanded}
      aria-label={expanded ? `Ringkas teks: ${text}` : `Tampilkan teks lengkap: ${text}`}
      title={expanded ? "Klik untuk merapikan" : "Klik untuk melihat teks lengkap"}
      onClick={() => setExpanded((current) => !current)}
      className={`block w-full cursor-pointer text-left ${
        expanded ? "whitespace-normal break-words" : "truncate"
      } ${className}`}
    >
      {text}
    </button>
  );
}
