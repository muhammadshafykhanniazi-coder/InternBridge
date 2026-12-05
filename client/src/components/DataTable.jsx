// Dense dark table in the SIS style. columns: [{ key, label, render?, className? }]
export default function DataTable({ columns, rows, rowKey = (r) => r._id ?? r.id, empty = 'Nothing to show.', onRowClick, selectedKey }) {
  return (
    <div className="overflow-x-auto rounded-2xl border border-line/70 bg-ink-900">
      <table className="w-full text-left text-sm">
        <thead className="bg-ink-850 font-mono text-[11px] uppercase tracking-[0.15em] text-muted">
          <tr>
            {columns.map((c) => (
              <th key={c.key} scope="col" className={`px-4 py-3 font-semibold ${c.className ?? ''}`}>
                {c.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-line/50">
          {rows.length === 0 ? (
            <tr>
              <td colSpan={columns.length} className="px-4 py-6 text-center text-muted">
                {empty}
              </td>
            </tr>
          ) : (
            rows.map((r) => (
              <tr
                key={rowKey(r)}
                onClick={onRowClick ? () => onRowClick(r) : undefined}
                className={`${onRowClick ? 'cursor-pointer hover:bg-ink-850' : ''} ${selectedKey && selectedKey === rowKey(r) ? 'bg-accent/10' : ''}`}
              >
                {columns.map((c) => (
                  <td key={c.key} className={`px-4 py-3 text-slate-200 ${c.className ?? ''}`}>
                    {c.render ? c.render(r) : r[c.key]}
                  </td>
                ))}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}
