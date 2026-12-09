// One structured "law" from theory_rules: a short rule, an optional
// table of forms, worked examples and a comparison with Russian. Used on
// the full topic page ("Законы и формы") and, in compact form, inside
// the wrong-answer breakdown on a grammar drill.
export default function RuleCard({ rule, index, compact = false }) {
  const pad = compact ? 'p-4' : 'p-5 lg:p-7';
  return (
    <div className={`rounded-2xl border border-neutral-800 bg-neutral-900 shadow-sm space-y-4 ${pad}`}>
      <div>
        {index != null && <div className="text-[11px] font-semibold uppercase tracking-wider text-indigo-400">Закон {index}</div>}
        <h3 className={`font-bold mt-0.5 ${compact ? 'text-base' : 'text-lg'}`}>{rule.title}</h3>
        {rule.body && <p className="mt-2 text-[15px] leading-relaxed text-neutral-300 whitespace-pre-line">{rule.body}</p>}
      </div>

      {rule.table && (
        <div className="rounded-xl bg-neutral-950 p-2 lg:p-3 overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr>
                {rule.table.headers.map((h, i) => (
                  <th key={i} className="text-left font-semibold text-indigo-400 px-3 py-2.5 border-b border-neutral-800">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rule.table.rows.map((row, r) => (
                <tr key={r} className="border-b border-neutral-800 last:border-0">
                  {row.map((cell, c) => (
                    <td key={c} className={`px-3 py-2.5 ${c === 0 ? 'text-neutral-400' : 'text-neutral-200 font-medium'}`}>
                      {cell}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {rule.examples?.length > 0 && (
        <div className="rounded-xl border border-indigo-500/20 bg-indigo-500/5 p-4">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-indigo-400 mb-2">Например</div>
          <div className="grid grid-cols-2 gap-x-4 gap-y-3">
            {rule.examples.map((ex, i) => (
              <div key={i}>
                <div className="inline-block font-bold text-indigo-400 border-b-2 border-dashed border-indigo-500/50 pb-0.5">{ex.text}</div>
                {ex.translation && <div className="text-xs text-neutral-500 mt-0.5">{ex.translation}</div>}
              </div>
            ))}
          </div>
        </div>
      )}

      {rule.compare_note && (
        <p className="text-xs text-neutral-500">
          <span className="font-medium">По сравнению с русским:</span> {rule.compare_note}
        </p>
      )}
    </div>
  );
}
