'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { Diamond } from 'lucide-react';
import { supabase } from '@/lib/supabaseClient';
import type { AudienceSnapshot, Distribution } from '@/lib/audiencePortraits';

type EventOption = { id: string; name: string };

type Result = { state: 'ready'; snapshot: AudienceSnapshot; events: EventOption[]; eventId: string }
	| { state: 'unassigned' }
	| { error: string };

export default function IntelligencePage() {
	const [result, setResult] = useState<Result | null>(null);
	const [events, setEvents] = useState<EventOption[]>([]);
	const [requested, setRequested] = useState('');

	useEffect(() => {
		const controller = new AbortController();
		async function load() {
			try {
				const { data: { session } } = await supabase.auth.getSession();
				if (!session || controller.signal.aborted) return;
				const url = requested ? `/api/intelligence?event=${encodeURIComponent(requested)}` : '/api/intelligence';
				const response = await fetch(url, {
					headers: { Authorization: `Bearer ${session.access_token}` },
					signal: controller.signal,
				});
				const next: Result = await response.json();
				if (controller.signal.aborted) return;
				if ('state' in next && next.state === 'ready') setEvents(next.events);
				setResult(next);
			} catch {
				if (!controller.signal.aborted) setResult({ error: 'Could not load Audience Intelligence. Refresh to try again.' });
			}
		}

		void load();
		return () => controller.abort();
	}, [requested]);

	const ready = result && 'state' in result && result.state === 'ready' ? result : null;
	const snapshot = ready?.snapshot ?? null;

	return (
		<div className='min-h-screen min-w-0 bg-[#f6f6f5]'>
			<div className='border-b border-gray-200 bg-white px-6 py-4 sm:px-7'>
				<p className='flex flex-wrap items-baseline gap-x-4 gap-y-1 text-lg font-black text-gray-950'>
					Intelligence
					{snapshot && <span className='text-sm font-normal text-gray-600'>Audience portrait · {snapshot.submissions} submissions</span>}
				</p>
			</div>
			<div className='mx-auto max-w-[105rem] px-6 py-8 sm:px-7'>
				<h1 className='mb-2 text-2xl font-black tracking-tight text-gray-950'>Audience Intelligence</h1>
				<p className='mb-6 max-w-2xl text-sm leading-relaxed text-gray-600'>
					Compare the two audience groups and see what each group is looking for.
				</p>
				{events.length > 1 && (
					<label className='mb-5 flex max-w-lg flex-col gap-1.5 text-sm font-bold text-gray-900'>
						Event
						<select
							value={requested || ready?.eventId || events[0]?.id}
							onChange={event => {
								setResult(null);
								setRequested(event.target.value);
							}}
							className='rounded-lg border border-gray-300 bg-white px-3 py-2 font-normal'
						>
							{events.map(event => <option key={event.id} value={event.id}>{event.name}</option>)}
						</select>
					</label>
				)}

				<div aria-live='polite'>
					{!result && <p role='status'>Loading audience data…</p>}
					{result && 'error' in result && <p role='alert'>{result.error}</p>}
					{result && 'state' in result && result.state === 'unassigned' && (
						<p className={panelClass}>Audience Intelligence is currently available to the FBS pilot account.</p>
					)}
				</div>
				{snapshot && <AudienceOverview snapshot={snapshot} />}
			</div>
		</div>
	);
}

const panelClass = 'min-w-0 rounded-xl border border-gray-200 bg-white p-5';
const labelClass = 'text-[11px] font-bold tracking-wider text-gray-600 uppercase';
const tierColors: Record<string, string> = {
	Hot: '#f04438',
	Warm: '#ef8b00',
	Qualified: '#4d9b40',
	Nurture: '#c6c6c6',
};

const percent = (part: number, total: number) => total ? Math.round(part / total * 100) : 0;

function Metric({ label, value, note }: { label: string; value: ReactNode; note: string }) {
	return (
		<div className={panelClass}>
			<p className={labelClass}>{label}</p>
			<p className='mt-1 text-3xl font-black tracking-tight text-gray-950 tabular-nums'>{value}</p>
			<p className='mt-1 text-xs text-gray-600'>{note}</p>
		</div>
	);
}

function ChartPanel({ label, title, data, bars = false }: { label: string; title: string; data: Distribution; bars?: boolean }) {
	const groups = data.groups.slice(0, 6);
	return (
		<section className={panelClass}>
			<p className={labelClass}>{label}</p>
			<h2 className='mt-2 text-base font-black text-gray-950'>{title}</h2>
			{groups.length ? (
				<ul className='mt-4 divide-y divide-gray-100'>
					{groups.map((group, index) => {
						const share = percent(group.count, data.answered);
						return (
							<li className='py-2.5 first:pt-0' key={group.title}>
								<div className='flex items-baseline justify-between gap-3 text-sm'>
									<span className='font-medium text-gray-800'>{group.title}</span>
									<span className='shrink-0 font-bold text-gray-900 tabular-nums'>{group.count} <span className='text-xs font-normal text-gray-600'>· {share}%</span></span>
								</div>
								{bars && (
									<div aria-hidden='true' className='mt-1.5 h-2 overflow-hidden rounded-full bg-gray-200'>
										<div className='h-full rounded-full bg-gray-950' style={{ width: `${share}%`, opacity: Math.max(0.35, 1 - index * 0.13) }} />
									</div>
								)}
							</li>
						);
					})}
				</ul>
			) : <p className='mt-4 text-sm text-gray-600'>No category has enough recorded answers to show a breakdown.</p>}
			<p className='mt-3 text-xs text-gray-600'>{data.answered} {data.answered === 1 ? 'answer' : 'answers'} recorded</p>
		</section>
	);
}

function tierGradient(tiers: Distribution['groups'], total: number) {
	let position = 0;
	const stops: string[] = [];
	for (const group of tiers) {
		const start = position;
		position += group.count / total * 100;
		stops.push(`${tierColors[group.title]} ${start}% ${position}%`);
	}
	return `conic-gradient(${stops.join(', ')})`;
}

function TierChart({ data }: { data: Distribution }) {
	const order = Object.keys(tierColors);
	const tiers = data.groups.toSorted((a, b) => order.indexOf(a.title) - order.indexOf(b.title));

	return (
		<section className={panelClass}>
			<p className={labelClass}>Lead quality</p>
			<h2 className='mt-2 text-base font-black text-gray-950'>Tier distribution</h2>
			{data.answered ? (
				<div className='mt-5 flex flex-wrap items-center gap-6'>
					<div aria-hidden='true' className='relative grid size-32 shrink-0 place-items-center rounded-full' style={{ background: tierGradient(tiers, data.answered) }}>
						<div className='grid size-23 place-content-center rounded-full bg-white text-center'>
							<span className='text-xl leading-tight font-black text-gray-950'>{data.answered}</span>
							<span className='text-xs text-gray-600'>scored</span>
						</div>
					</div>
					<ul className='min-w-36 flex-1 space-y-3'>
						{tiers.map(group => (
							<li key={group.title} className='flex items-center gap-2 text-sm'>
								<span aria-hidden='true' className='size-3 rounded-sm' style={{ backgroundColor: tierColors[group.title] }} />
								<span className='font-bold text-gray-900'>{group.title}</span>
								<span className='ml-auto tabular-nums text-gray-700'>{group.count} · {percent(group.count, data.answered)}%</span>
							</li>
						))}
					</ul>
				</div>
			) : <p className='mt-4 text-sm text-gray-600'>No recorded lead scores.</p>}
		</section>
	);
}

function AudienceOverview({ snapshot }: { snapshot: AudienceSnapshot }) {
	const d = snapshot.distributions;
	const priority = d.relocation.groups.find(group => group.title === 'Yes');
	const popularPathway = d.pathway.groups[0];
	return (
		<>
			<div className='mb-4 flex items-start gap-3 rounded-xl border border-lime-300 bg-lime-50 p-4 text-sm leading-relaxed text-lime-950'>
				<Diamond aria-hidden='true' className='mt-0.5 size-4 shrink-0' />
				<p><strong>{snapshot.event}</strong><br />{snapshot.submissions} event submissions</p>
			</div>

			{snapshot.statusAnswered > 0 && (
				<section className='mb-6' aria-labelledby='audience-portraits'>
					<h2 id='audience-portraits' className='mb-1 text-lg font-black text-gray-950'>Audience portraits</h2>
					<p className='mb-4 text-sm text-gray-600'>{snapshot.statusAnswered} of {snapshot.submissions} submissions answered the {snapshot.statusBasis === 'citizenship' ? 'U.S. citizenship' : 'U.S. citizenship or residency'} question. Each portrait uses responses from its own group.</p>
					<div className='grid gap-4 lg:grid-cols-2'>
						{snapshot.portraits.map(portrait => (
							<article key={portrait.title} className={panelClass}>
								<h3 className='text-base font-black text-gray-950'>{portrait.title}</h3>
								<p className='mt-1 text-sm font-medium text-gray-700'>{portrait.count} of {snapshot.statusAnswered} U.S. status responses · {percent(portrait.count, snapshot.statusAnswered)}%</p>
								<dl className='mt-4 divide-y divide-gray-100'>
									{portrait.dimensions.map(({ label, data }) => (
										<div className='py-3 first:pt-0 last:pb-0' key={label}>
											<dt className='mb-1 text-xs font-semibold text-gray-600'>{label}</dt>
											<dd>
												<ul className='space-y-1'>
													{data.groups.slice(0, 2).map(group => (
														<li key={group.title} className='flex justify-between gap-3 text-sm text-gray-950'>
															<span>{group.title}</span>
															<span className='shrink-0 text-xs tabular-nums text-gray-700'>{group.count} of {data.answered}</span>
														</li>
													))}
												</ul>
											</dd>
										</div>
									))}
								</dl>
							</article>
						))}
					</div>
				</section>
			)}

			<details className='rounded-xl border border-gray-200 bg-white p-4'>
				<summary className='cursor-pointer px-1 text-sm font-bold text-gray-900'>Event-wide breakdown</summary>
				<div className='mt-4'>

					<div className='mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4'>
						<Metric label='Average lead score' value={snapshot.averageScore === null ? '—' : snapshot.averageScore.toFixed(1)} note={`Out of 100 · ${snapshot.scored} scored submissions`} />
						<Metric label='Hot lead rate' value={snapshot.scored ? `${percent(snapshot.hot, snapshot.scored)}%` : '—'} note={`${snapshot.hot} of ${snapshot.scored} scored · 70 or higher`} />
						<Metric label='Countries represented' value={snapshot.countryCount} note={`${d.country.answered} of ${snapshot.submissions} with a country or location answer`} />
						{snapshot.calls.recorded ? (
							<Metric label='Call completion' value={`${percent(snapshot.calls.completed, snapshot.calls.recorded)}%`} note={`${snapshot.calls.completed} of ${snapshot.calls.recorded} final call outcomes`} />
						) : (
							<Metric label='Considering a move' value={priority ? `${percent(priority.count, d.relocation.answered)}%` : '—'} note='Within 12 months · share of respondents' />
						)}
					</div>

					<div className='mb-4 grid gap-4 lg:grid-cols-2'>
						<TierChart data={snapshot.tiers} />
						<ChartPanel label='Destination demand' title='Programme interest' data={d.pathway} bars />
					</div>

					<div className='mb-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-3'>
						<ChartPanel label='Urgency' title='Relocation within 12 months' data={d.relocation} bars />
						<ChartPanel label='Geography' title='Reported countries and locations' data={d.country} bars />
						<ChartPanel label='Residency stage' title='Residency status' data={d.residency} />
						<ChartPanel label='Financial profile' title='Reported annual income' data={d.income} />
						<ChartPanel label='Life stage' title='Current situation' data={d.situation} />
						{d.family.answered > 0 && <ChartPanel label='Household' title='Relocating alone or with family' data={d.family} />}
					</div>

					{(priority || popularPathway) && (
						<section className='mt-6 grid gap-4 lg:grid-cols-2' aria-label='Observed signals'>
							{priority && (
								<div className='rounded-xl bg-lime-50 p-5 text-lime-950'>
									<h2 className='font-black'>Near-term demand</h2>
									<p className='mt-1 text-sm'>{priority.count} of {d.relocation.answered} respondents said they are actively considering a move within 12 months.</p>
								</div>
							)}
							{popularPathway && (
								<div className='rounded-xl bg-gray-100 p-5 text-gray-950'>
									<h2 className='font-black'>Leading programme</h2>
									<p className='mt-1 text-sm'>{popularPathway.title} was selected on {popularPathway.count} of {d.pathway.answered} submissions that answered the programme question.</p>
								</div>
							)}
						</section>
					)}
				</div>
			</details>

			<p className='mt-5 text-xs leading-relaxed text-gray-600'>Only answers with enough responses are shown. Each count uses the answers available for that question.</p>
		</>
	);
}
