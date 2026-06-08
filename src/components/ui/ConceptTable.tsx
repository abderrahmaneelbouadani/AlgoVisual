interface ConceptTableProps {
  headers: string[];
  rows: string[][];
  isDark: boolean;
}

export function ConceptTable({ headers, rows, isDark }: ConceptTableProps) {
  return (
    <div className="mt-3 overflow-x-auto rounded-lg border border-opacity-50"
      style={{ borderColor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.10)' }}
    >
      <table className="w-full text-sm border-collapse">
        <thead>
          <tr>
            {headers.map((h, i) => (
              <th
                key={i}
                className={`text-left text-xs font-semibold uppercase tracking-wide px-4 py-2.5 whitespace-nowrap ${
                  isDark
                    ? 'bg-[#1A1D2E] text-gray-400 border-b border-white/[0.06]'
                    : 'bg-gray-100 text-gray-500 border-b border-gray-200'
                }`}
              >
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, ri) => (
            <tr
              key={ri}
              className={
                ri % 2 === 0
                  ? isDark ? 'bg-transparent' : 'bg-white'
                  : isDark ? 'bg-white/[0.02]' : 'bg-gray-50/60'
              }
            >
              {row.map((cell, ci) => (
                <td
                  key={ci}
                  className={`px-4 py-2.5 border-b whitespace-nowrap ${
                    isDark ? 'border-white/[0.04]' : 'border-gray-100'
                  } ${
                    ci === 0
                      ? `font-mono font-semibold text-sm ${isDark ? 'text-[#a78bfa]' : 'text-[#6366F1]'}`
                      : ci === row.length - 1 && row.length > 2
                      ? `font-mono text-sm ${isDark ? 'text-[#34d399]' : 'text-emerald-700'}`
                      : `text-sm ${isDark ? 'text-gray-300' : 'text-gray-700'}`
                  }`}
                >
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
