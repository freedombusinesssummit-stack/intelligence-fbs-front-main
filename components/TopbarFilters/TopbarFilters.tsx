'use client';

import { useLeadStore, type Tier } from '@/store/leadStore';

const tiers = [
	{ value: 'ALL', label: 'All', dot: '' },
	{ value: 'HOT', label: 'Hot', dot: 'bg-red-500' },
	{ value: 'WARM', label: 'Warm', dot: 'bg-amber-500' },
	{ value: 'QUALIFIED', label: 'Qualified', dot: 'bg-green-600' },
	{ value: 'NURTURE', label: 'Nurture', dot: 'bg-gray-500' },
] as const;

export default function TopBarFilters({ counts }: { counts?: Record<Tier, number> }) {
	const filter = useLeadStore(state => state.filter);
	const setFilter = useLeadStore(state => state.setFilter);

	return (
		<div role='group' aria-label='Lead tiers' className='flex flex-wrap gap-1.5'>
			{tiers.map(({ value, label, dot }) => {
				const active = filter === value;
				return (
					<button
						type='button'
						key={value}
						aria-pressed={active}
						onClick={() => setFilter(value)}
						className={`inline-flex min-h-9 items-center gap-1.5 whitespace-nowrap rounded-md border px-2.5 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gray-900 ${active
							? 'border-gray-900 bg-gray-900 text-white'
							: 'border-gray-200 bg-white text-gray-700 hover:border-gray-400 hover:bg-gray-50'}`}
					>
						{dot && <span aria-hidden='true' className={`size-2 rounded-full ${dot}`} />}
						{label}
						{counts && (
							<span className={`ml-0.5 min-w-4 text-right text-sm font-semibold tabular-nums ${active ? 'text-white' : 'text-gray-900'}`}>
								{counts[value]}
							</span>
						)}
					</button>
				);
			})}
		</div>
	);
}
