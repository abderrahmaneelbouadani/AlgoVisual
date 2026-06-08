import { useState } from 'react';
import { Copy, Check } from 'lucide-react';
import { highlight } from '../../lib/language';
import { useSettingsStore } from '../../store/settingsStore';

interface CodeBlockProps {
  code: string;
  className?: string;
}

export function CodeBlock({ code, className = '' }: CodeBlockProps) {
  const [copied, setCopied] = useState(false);
  const isDark = useSettingsStore((s) => s.theme) === 'dark';

  const handleCopy = () => {
    try {
      navigator.clipboard.writeText(code);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = code;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className={`relative group ${className}`}>
      <pre
        className={`p-3 pr-10 rounded-lg text-sm font-mono overflow-x-auto leading-relaxed ${
          isDark
            ? 'bg-[#0c0e14] text-gray-200'
            : 'bg-gray-50 text-gray-800 border border-gray-200'
        }`}
        dangerouslySetInnerHTML={{ __html: highlight(code) }}
      />
      <button
        onClick={handleCopy}
        title={copied ? 'Copié !' : 'Copier'}
        className={`absolute top-2 right-2 p-1.5 rounded transition-all
          opacity-0 group-hover:opacity-100
          ${
            isDark
              ? 'bg-[#1A1D2E] hover:bg-[#21253A] text-gray-400 hover:text-white'
              : 'bg-white hover:bg-gray-100 text-gray-500 hover:text-gray-700 border border-gray-200'
          }`}
      >
        {copied
          ? <Check className="w-3.5 h-3.5 text-green-500" />
          : <Copy className="w-3.5 h-3.5" />}
      </button>
    </div>
  );
}
