'use client';

import { useLeadStore } from '@/store/leadStore';

export default function TopBarFilters() {
	const filter = useLeadStore(state => state.filter);
	const setFilter = useLeadStore(state => state.setFilter);

	const base =
		'h-[30px] border whitespace-nowrap px-3 text-xs rounded-md flex items-center gap-1 transition-colors';
	const active = 'border-black bg-black text-white';
	const inactive =
		'cursor-pointer border-gray-200 bg-white text-gray-700 hover:bg-gray-100';

	return (
		<div className='flex shrink-0 items-center gap-1'>
			<button
				onClick={() => setFilter('ALL')}
				className={`${base} ${filter === 'ALL' ? active : inactive}`}
			>
				All
			</button>
			<button
				onClick={() => setFilter('HOT')}
				className={`${base} ${filter === 'HOT' ? active : inactive}`}
			>
				🔴 HOT
			</button>
			<button
				onClick={() => setFilter('WARM')}
				className={`${base} ${filter === 'WARM' ? active : inactive}`}
			>
				🟡 WARM
			</button>
			<button
				onClick={() => setFilter('QUALIFIED')}
				className={`${base} ${filter === 'QUALIFIED' ? active : inactive}`}
			>
				🟢 QUALIFIED
			</button>
			<button
				onClick={() => setFilter('NURTURE')}
				className={`${base} ${filter === 'NURTURE' ? active : inactive}`}
			>
				⚫ NURTURE
			</button>
		</div>
	);
}
