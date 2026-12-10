import React from 'react';
import { FOUND_US_AI, FOUND_US_OPTIONS } from '../lib/foundUs';

interface FoundUsFieldsProps {
  idPrefix: string;
  value: string;
  detail: string;
  onChange: (value: string) => void;
  onDetailChange: (detail: string) => void;
}

// Optional "How did you find us?" question. Picking the AI option shows one more box
// asking what they typed and which AI.
export const FoundUsFields: React.FC<FoundUsFieldsProps> = ({ idPrefix, value, detail, onChange, onDetailChange }) => {
  const fieldClass =
    'w-full px-3 py-2 rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-950 focus:ring-2 focus:ring-amber-500 outline-hidden text-xs';
  return (
    <div className="space-y-2">
      <div>
        <label htmlFor={`${idPrefix}-found-us`} className="block font-bold mb-1">
          How did you find us? <span className="font-normal text-stone-500">(optional)</span>
        </label>
        <select id={`${idPrefix}-found-us`} value={value} onChange={(e) => onChange(e.target.value)} className={fieldClass}>
          <option value="">Choose one</option>
          {FOUND_US_OPTIONS.map((o) => (
            <option key={o} value={o}>
              {o}
            </option>
          ))}
        </select>
      </div>
      {value === FOUND_US_AI && (
        <div>
          <label htmlFor={`${idPrefix}-found-us-detail`} className="block font-bold mb-1">
            What did you type, and which AI? <span className="font-normal text-stone-500">(optional)</span>
          </label>
          <input
            id={`${idPrefix}-found-us-detail`}
            type="text"
            maxLength={500}
            value={detail}
            onChange={(e) => onDetailChange(e.target.value)}
            placeholder='e.g. "estate cleanout companies near Tampa" in ChatGPT'
            className={fieldClass}
          />
        </div>
      )}
    </div>
  );
};
