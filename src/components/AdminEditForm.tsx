import React, { useState } from 'react';
import { Listing, PendingSubmission } from '../types';
import { AdminEditFields, editListingAdmin, editPendingAdmin } from '../lib/api';

const CATEGORIES = [
  'Estate Cleanouts',
  'Senior Move Management',
  'Junk Removal & Hauling',
  'Liquidation & Estate Sales',
  'Content Appraisal & Downsizing',
];

// Words that claim something we can't back up. Shown as a gentle warning while editing,
// never blocked - the admin decides.
const CLAIM_WORDS = /\b(best|leading|premier|top[- ]rated|#1|number one|trusted|verified|certified|licensed|insured|bonded|guaranteed?|award[- ]winning)\b/gi;

type Target = { kind: 'pending'; item: PendingSubmission } | { kind: 'listing'; item: Listing };

interface AdminEditFormProps {
  target: Target;
  adminPassword: string;
  onSaved: (saved: Target) => void;
  onCancel: () => void;
}

function initialFields(target: Target): AdminEditFields {
  const i = target.item;
  const base: AdminEditFields = {
    name: i.name,
    category: i.category,
    city: i.city,
    state: i.state,
    phone: i.phone || '',
    website: i.website === 'https://example.com' ? '' : i.website || '',
    email: i.email || '',
    description: i.description || '',
    services: (i.services || []).join(', '),
  };
  if (target.kind === 'pending') return { ...base, contactName: target.item.contactName || '' };
  const l = target.item;
  return {
    ...base,
    tagline: l.tagline || '',
    hours: l.hours || '',
    address: l.address || '',
    yearsInBusiness: l.yearsInBusiness != null ? String(l.yearsInBusiness) : '',
    insured: !!l.insured,
    bonded: !!l.bonded,
  };
}

export const AdminEditForm: React.FC<AdminEditFormProps> = ({ target, adminPassword, onSaved, onCancel }) => {
  const [fields, setFields] = useState<AdminEditFields>(() => initialFields(target));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const set = <K extends keyof AdminEditFields>(key: K, value: AdminEditFields[K]) => setFields((f) => ({ ...f, [key]: value }));

  const claimWords = Array.from(
    new Set(`${fields.name} ${fields.tagline || ''} ${fields.description}`.match(CLAIM_WORDS)?.map((w) => w.toLowerCase()) || [])
  );

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      if (target.kind === 'pending') {
        onSaved({ kind: 'pending', item: await editPendingAdmin(target.item.id, fields, adminPassword) });
      } else {
        onSaved({ kind: 'listing', item: await editListingAdmin(target.item.id, fields, adminPassword) });
      }
    } catch (err: any) {
      setError(err?.message || 'Could not save.');
    } finally {
      setSaving(false);
    }
  };

  const input =
    'w-full px-3 py-2 rounded-lg border border-stone-300 dark:border-stone-600 bg-white dark:bg-stone-900 text-stone-900 dark:text-stone-100 text-sm focus:ring-2 focus:ring-amber-500 outline-hidden';
  const label = 'block text-xs font-bold text-stone-600 dark:text-stone-300 mb-1';
  const idp = `admin-edit-${target.item.id}`;

  return (
    <form onSubmit={save} className="mt-4 pt-4 border-t border-stone-200 dark:border-stone-700 space-y-3" id={idp}>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="sm:col-span-2">
          <label className={label} htmlFor={`${idp}-name`}>Business name</label>
          <input id={`${idp}-name`} className={input} value={fields.name} onChange={(e) => set('name', e.target.value)} required />
        </div>
        <div>
          <label className={label} htmlFor={`${idp}-category`}>Category</label>
          <select id={`${idp}-category`} className={input} value={fields.category} onChange={(e) => set('category', e.target.value)}>
            {!CATEGORIES.includes(fields.category) && <option value={fields.category}>{fields.category} (pick one below)</option>}
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>
        <div className="grid grid-cols-3 gap-2">
          <div className="col-span-2">
            <label className={label} htmlFor={`${idp}-city`}>City</label>
            <input id={`${idp}-city`} className={input} value={fields.city} onChange={(e) => set('city', e.target.value)} required />
          </div>
          <div>
            <label className={label} htmlFor={`${idp}-state`}>State</label>
            <input id={`${idp}-state`} className={input} value={fields.state} maxLength={2} onChange={(e) => set('state', e.target.value.toUpperCase())} required />
          </div>
        </div>
        <div>
          <label className={label} htmlFor={`${idp}-phone`}>Phone</label>
          <input id={`${idp}-phone`} className={input} value={fields.phone} onChange={(e) => set('phone', e.target.value)} />
        </div>
        <div>
          <label className={label} htmlFor={`${idp}-website`}>Website</label>
          <input id={`${idp}-website`} className={input} value={fields.website} onChange={(e) => set('website', e.target.value)} />
        </div>
        <div>
          <label className={label} htmlFor={`${idp}-email`}>Email</label>
          <input id={`${idp}-email`} className={input} type="email" value={fields.email} onChange={(e) => set('email', e.target.value)} required={target.kind === 'pending'} />
        </div>
        {target.kind === 'pending' ? (
          <div>
            <label className={label} htmlFor={`${idp}-contact`}>Contact name</label>
            <input id={`${idp}-contact`} className={input} value={fields.contactName} onChange={(e) => set('contactName', e.target.value)} />
          </div>
        ) : (
          <div>
            <label className={label} htmlFor={`${idp}-tagline`}>Tagline</label>
            <input id={`${idp}-tagline`} className={input} value={fields.tagline} onChange={(e) => set('tagline', e.target.value)} />
          </div>
        )}
        <div className="sm:col-span-2">
          <label className={label} htmlFor={`${idp}-description`}>Description</label>
          <textarea id={`${idp}-description`} rows={4} className={input} value={fields.description} onChange={(e) => set('description', e.target.value)} />
        </div>
        <div className="sm:col-span-2">
          <label className={label} htmlFor={`${idp}-services`}>Services (comma separated)</label>
          <input id={`${idp}-services`} className={input} value={fields.services} onChange={(e) => set('services', e.target.value)} />
        </div>
        {target.kind === 'listing' && (
          <>
            <div>
              <label className={label} htmlFor={`${idp}-hours`}>Hours</label>
              <input id={`${idp}-hours`} className={input} value={fields.hours} onChange={(e) => set('hours', e.target.value)} />
            </div>
            <div>
              <label className={label} htmlFor={`${idp}-address`}>Address</label>
              <input id={`${idp}-address`} className={input} value={fields.address} onChange={(e) => set('address', e.target.value)} />
            </div>
            <div>
              <label className={label} htmlFor={`${idp}-years`}>Years in business</label>
              <input id={`${idp}-years`} className={input} inputMode="numeric" value={fields.yearsInBusiness} onChange={(e) => set('yearsInBusiness', e.target.value)} />
            </div>
            <div className="flex items-end gap-4 text-sm text-stone-700 dark:text-stone-200 pb-2">
              <label className="flex items-center gap-1.5">
                <input type="checkbox" checked={!!fields.insured} onChange={(e) => set('insured', e.target.checked)} className="accent-amber-600" /> Insured
              </label>
              <label className="flex items-center gap-1.5">
                <input type="checkbox" checked={!!fields.bonded} onChange={(e) => set('bonded', e.target.checked)} className="accent-amber-600" /> Bonded
              </label>
            </div>
          </>
        )}
      </div>

      {claimWords.length > 0 && (
        <p className="text-xs text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-lg px-3 py-2">
          Contains claims we can't check: {claimWords.map((w) => `"${w}"`).join(', ')}. Consider rewording.
        </p>
      )}
      {error && <p className="text-sm text-red-600 dark:text-red-400">{error}</p>}

      <div className="flex justify-end gap-2">
        <button type="button" onClick={onCancel} className="px-4 py-2 rounded-lg text-sm font-bold text-stone-600 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-stone-700">
          Cancel
        </button>
        <button type="submit" disabled={saving} className="px-4 py-2 rounded-lg text-sm font-bold bg-amber-600 hover:bg-amber-700 disabled:opacity-60 text-white" id={`${idp}-save`}>
          {saving ? 'Saving...' : 'Save changes'}
        </button>
      </div>
    </form>
  );
};

export type AdminEditTarget = Target;
