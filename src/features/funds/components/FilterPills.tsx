import clsx from 'clsx';
import type { FilterType } from '../types';

interface FilterPillsProps {
  activeFilter: FilterType;
  onFilterChange: (filter: FilterType) => void;
  counts?: {
    all: number;
    pending: number;
    flagged: number;
    paid: number;
  };
}

const filters: { value: FilterType; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'pending', label: 'Pending' },
  { value: 'flagged', label: 'Flagged' },
  { value: 'paid', label: 'Paid' },
];

export function FilterPills({ activeFilter, onFilterChange, counts }: FilterPillsProps) {
  return (
    <div className="flex flex-wrap gap-2">
      {filters.map(({ value, label }) => {
        const isActive = activeFilter === value;
        const count = counts?.[value];
        
        return (
          <button
            key={value}
            onClick={() => onFilterChange(value)}
            className={clsx(
              'px-4 py-2 rounded-full text-sm font-medium transition-all',
              'border focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-slate-400',
              isActive
                ? 'bg-slate-800 text-white border-slate-800'
                : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300 hover:bg-slate-50'
            )}
          >
            {label}
            {count !== undefined && (
              <span className={clsx(
                'ml-2 px-1.5 py-0.5 text-xs rounded-full',
                isActive ? 'bg-white/20' : 'bg-slate-100'
              )}>
                {count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

