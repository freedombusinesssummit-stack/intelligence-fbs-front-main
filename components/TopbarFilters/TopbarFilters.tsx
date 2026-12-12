'use client';

import { useLeadStore, type Tier } from '@/store/leadStore';

const tiers = [
	{ value: 'ALL', label: 'All', dot: '', count: 'text-gray-950' },
	{ value: 'HOT', label: 'Hot', dot: 'bg-red-500', count: 'text-red-700' },
	{ value: 'WARM', label: 'Warm', dot: 'bg-amber-500', count: 'text-amber-700' },
	{ value: 'QUALIFIED', label: 'Qualified', dot: 'bg-green-600', count: 'text-green-700' },
	{ value: 'NURTURE', label: 'Nurture', dot: 'bg-gray-500', count: 'text-gray-600' },
] as const;

export default function TopBarFilters({ counts }: { counts?: Record<Tier, number> }) {
	const filter = useLeadStore(state => state.filter);
	const setFilter = useLeadStore(state => state.setFilter);

	return (
		<div role='group' aria-label='Lead tiers' className={counts ? 'grid grid-cols-3 gap-2 sm:grid-cols-5' : 'flex flex-wrap gap-1.5'}>
			{tiers.map(({ value, label, dot, count }) => {
				const active = filter === value;
				return (
					<button
						type='button'
						key={value}
						aria-pressed={active}
						onClick={() => setFilter(value)}
						className={`inline-flex whitespace-nowrap rounded-md border text-xs font-medium transition-colors ${counts ? 'min-w-0 flex-col items-start gap-2 rounded-xl px-2.5 py-3 sm:px-4' : 'min-h-9 items-center gap-1.5 px-2.5'} focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gray-900 ${active
							? counts ? 'border-gray-900 bg-gray-50 text-gray-950 ring-1 ring-gray-900' : 'border-gray-900 bg-gray-900 text-white'
							: 'border-gray-200 bg-white text-gray-700 hover:border-gray-400 hover:bg-gray-50'}`}
					>
						<span className={`flex items-center gap-1.5 ${counts ? 'text-[11px] font-semibold uppercase tracking-wide' : ''}`}>
							{dot && <span aria-hidden='true' className={`size-2 rounded-full ${dot}`} />}
							{label}
						</span>
						{counts && (
							<span className={`text-[30px] font-bold leading-none tracking-tight tabular-nums ${count}`}>
								{counts[value]}
							</span>
						)}
					</button>
				);
			})}
		</div>
	);
}
