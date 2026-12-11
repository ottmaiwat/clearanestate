import React, { useEffect, useState } from 'react';
import { fetchFoundUsAdmin, FoundUsCounts } from '../lib/api';
import { FOUND_US_AI } from '../lib/foundUs';

interface FoundUsPanelProps {
  adminPassword: string | null;
  dbConfigured: boolean;
}

const FORM_LABELS: Record<string, string> = {
  listing: 'Listing submissions',
  quote: 'Estimate requests',
  claim: 'Claim requests',
};

const FORM_NOUNS: Record<string, string> = {
  listing: 'listing submission',
  quote: 'estimate request',
  claim: 'claim request',
};

function monthLabel(key: string): string {
  const [y, m] = key.split('-').map(Number);
  return new Date(y, m - 1, 1).toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
}

// The "How did you find us?" tally for the monthly AI visibility report.
export const FoundUsPanel: React.FC<FoundUsPanelProps> = ({ adminPassword, dbConfigured }) => {
  const [month, setMonth] = useState<string | undefined>(undefined);
  const [data, setData] = useState<FoundUsCounts | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!dbConfigured || !adminPassword) return;
    setLoading(true);
    setError(null);
    fetchFoundUsAdmin(adminPassword, month)
      .then(setData)
      .catch((e) => setError(e.message || 'Failed to load the count.'))
      .finally(() => setLoading(false));
  }, [adminPassword, dbConfigured, month]);

  if (!dbConfigured) return null;

  const max = data ? Math.max(1, ...data.counts.map((c) => c.count)) : 1;

  return (
    <div className="space-y-4" id="admin-found-us">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-2xl font-bold text-stone-900 dark:text-stone-100">How did you find us?</h2>
        {data && (
          <select
            id="admin-found-us-month"
            value={data.month}
            onChange={(e) => setMonth(e.target.value)}
            className="px-3 py-1.5 rounded-lg text-sm font-bold bg-stone-200/80 dark:bg-stone-700 text-stone-700 dark:text-stone-200 border-0"
          >
            {data.months.map((m) => (
              <option key={m} value={m}>{monthLabel(m)}</option>
            ))}
          </select>
        )}
      </div>

      {error && <p className="text-sm text-red-600 dark:text-red-400">{error}</p>}
      {loading && !data && <p className="text-stone-500">Loading…</p>}

      {data && (
        <div className="bg-white dark:bg-stone-800 rounded-2xl border border-stone-200 dark:border-stone-700 p-4 space-y-4">
          <p className="text-sm text-stone-600 dark:text-stone-400">
            {data.total === 0
              ? `No forms were sent in ${monthLabel(data.month)}.`
              : `${data.total} form${data.total === 1 ? '' : 's'} sent in ${monthLabel(data.month)}: ` +
                data.byForm.filter((f) => f.count > 0).map((f) => `${f.count} ${FORM_NOUNS[f.form]}${f.count === 1 ? '' : 's'}`).join(', ') + '.'}
          </p>

          <table className="w-full text-sm">
            <tbody>
              {data.counts.map((c) => (
                <tr key={c.answer} className="border-t border-stone-100 dark:border-stone-700 first:border-t-0">
                  <td className={`py-2 pr-3 whitespace-nowrap ${c.answer === FOUND_US_AI ? 'font-bold text-stone-900 dark:text-stone-100' : 'text-stone-700 dark:text-stone-300'}`}>
                    {c.answer}
                  </td>
                  <td className="py-2 w-full">
                    <div className="h-2.5 rounded-full bg-stone-100 dark:bg-stone-700 overflow-hidden">
                      <div className="h-full bg-amber-500 rounded-full" style={{ width: `${(c.count / max) * 100}%` }} />
                    </div>
                  </td>
                  <td className="py-2 pl-3 text-right font-bold tabular-nums text-stone-900 dark:text-stone-100">{c.count}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <div>
            <h3 className="text-sm font-bold text-stone-700 dark:text-stone-300 mb-2">What people typed when they picked the AI answer</h3>
            {data.aiDetails.length === 0 ? (
              <p className="text-sm text-stone-500">Nothing this month.</p>
            ) : (
              <ul className="space-y-1.5 text-sm">
                {data.aiDetails.map((d, i) => (
                  <li key={i} className="text-stone-700 dark:text-stone-300">
                    “{d.detail}” <span className="text-stone-500">({FORM_LABELS[d.form] ?? d.form}, {d.date})</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
