import React, { useState } from 'react';
import { Check, Copy } from 'lucide-react';

interface CopyableLinkProps {
  url: string;
  label?: string;
}

export const CopyableLink: React.FC<CopyableLinkProps> = ({ url, label }) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    await navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="space-y-1">
      {label && <span className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400">{label}</span>}
      <div className="flex items-center gap-2">
        <input
          type="text"
          readOnly
          value={url}
          onFocus={(e) => e.target.select()}
          className="flex-1 min-w-0 px-2.5 py-1.5 rounded-[4px] border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-mono text-[11px]"
        />
        <button
          type="button"
          onClick={handleCopy}
          className="px-2.5 py-1.5 rounded-[4px] text-xs font-semibold flex items-center gap-1 bg-blue-600 text-white hover:bg-blue-700 cursor-pointer shrink-0"
        >
          {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
          {copied ? 'Copied' : 'Copy'}
        </button>
      </div>
    </div>
  );
};
