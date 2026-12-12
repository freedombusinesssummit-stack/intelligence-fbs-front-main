'use client';

import { useEffect, useRef, useState } from 'react';
import { ChevronDown, Globe, X, type LucideIcon } from 'lucide-react';

type Props = {
	label: string;
	icon?: LucideIcon;
	options: string[];
	labels?: Record<string, string>;
	singleLine?: boolean;
	selected: string[] | null;
	onChange: (v: string[] | null) => void;
};

export default function MultiSelectFilter({ label, icon: Icon = Globe, options, labels, singleLine = false, selected: selectedProp, onChange }: Props) {
	const [open, setOpen] = useState(false);
	const ref = useRef<HTMLDivElement>(null);
	const selected = selectedProp ?? [];
	const displayName = (opt: string) => labels?.[opt] ?? opt;

	useEffect(() => {
		const handler = (e: MouseEvent) => {
			if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
		};
		document.addEventListener('mousedown', handler);
		return () => document.removeEventListener('mousedown', handler);
	}, []);

	if (options.length === 0) return null;

	function toggle(opt: string) {
		const next = selected.includes(opt)
			? selected.filter(v => v !== opt)
			: [...selected, opt];
		onChange(next.length > 0 ? next : null);
	}

	const displayLabel =
		selected.length === 0
			? label
			: selected.length === 1
				? displayName(selected[0])
				: `${selected.length} selected`;

	const isActive = selected.length > 0;

	return (
		<div ref={ref} className='relative min-w-0 max-w-full'>
			<button
				type='button'
				aria-label={selected.length ? `${label}: ${displayLabel}` : label}
				aria-expanded={open}
				onClick={() => setOpen(v => !v)}
				className={`flex max-w-full items-center gap-1.5 text-xs font-medium border rounded-md py-1.5 transition-colors ${singleLine ? 'px-2 sm:px-3' : 'px-3'} ${
					isActive
						? 'border-gray-800 bg-gray-900 text-white'
						: 'border-gray-300 text-gray-600 hover:bg-gray-50 hover:border-gray-400'
				}`}
			>
				<Icon size={13} className='shrink-0' />
				<span className={singleLine ? 'min-w-0 truncate text-left' : labels ? 'max-w-64 text-left leading-snug' : 'max-w-28 truncate'} title={displayLabel}>{displayLabel}</span>
				{isActive ? (
					<X
						size={11}
						className='ml-0.5 shrink-0 opacity-70 hover:opacity-100'
						aria-hidden='true'
						onClick={e => { e.stopPropagation(); onChange(null); }}
					/>
				) : (
					<ChevronDown size={11} className='ml-0.5 shrink-0 opacity-50' />
				)}
			</button>

			{open && (
				<div className={`fixed inset-x-4 bottom-4 z-50 overflow-hidden rounded-xl border border-gray-200 bg-white py-1.5 shadow-lg sm:absolute sm:inset-x-auto sm:bottom-auto sm:left-0 sm:top-full sm:mt-1.5 ${singleLine ? 'sm:w-max sm:min-w-64 sm:max-w-[min(34rem,80vw)]' : 'sm:w-64'}`}>
					<button
						onClick={() => { onChange(null); setOpen(false); }}
						className={`w-full text-left px-3 py-2 text-xs hover:bg-gray-50 transition-colors ${selected.length === 0 ? 'font-bold text-gray-900' : 'text-gray-500'}`}
					>
						All
					</button>
					<div className='border-t border-gray-100 my-1' />
					<div className='max-h-60 overflow-y-auto'>
						{options.map(opt => {
							const checked = selected.includes(opt);
							return (
								<button
									key={opt}
									aria-pressed={checked}
									onClick={() => toggle(opt)}
									className='w-full flex items-center gap-2.5 px-3 py-2 text-xs hover:bg-gray-50 transition-colors leading-snug text-left'
								>
									<span className={`w-3.5 h-3.5 shrink-0 rounded border flex items-center justify-center ${checked ? 'bg-gray-900 border-gray-900' : 'border-gray-300'}`}>
										{checked && (
											<svg viewBox='0 0 10 8' className='w-2 h-2 fill-white'>
												<path d='M1 4l3 3 5-6' stroke='white' strokeWidth='1.5' fill='none' strokeLinecap='round' strokeLinejoin='round' />
											</svg>
										)}
									</span>
									<span title={displayName(opt)} className={`${singleLine ? 'min-w-0 truncate' : ''} ${checked ? 'font-semibold text-gray-900' : 'text-gray-700'}`}>{displayName(opt)}</span>
								</button>
							);
						})}
					</div>
				</div>
			)}
		</div>
	);
}
