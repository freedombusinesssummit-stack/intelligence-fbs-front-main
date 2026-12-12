'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { useUserStore } from '@/store/useUserStore';
import { useLeadStore } from '@/store/leadStore';
import { supabase } from '@/lib/supabaseClient';
import { usePartnerLeads } from '@/hooks/usePartnerLeads';
import { FORM_NAMES } from '@/lib/formNames';

const LS_KEY = 'ob_state_v1';

const inp =
	'w-full px-3 py-2 border bg-white border-[#E5E5E5] rounded-lg text-sm outline-none focus:border-black placeholder:text-[#ccc] transition-colors';

export default function DashboardPage() {
	const { user, profile, forms, fetchUser } = useUserStore();
	const leads = useLeadStore(s => s.leads);
	const lastUpdated = useLeadStore(s => s.lastUpdated);
	const loadError = useLeadStore(s => s.loadError);
	const formNames = useLeadStore(s => s.formNames);
	const loadingLeads = usePartnerLeads() || (!lastUpdated && !loadError);

	const [newFormId, setNewFormId] = useState('');
	const [integrationsLoading, setIntegrationsLoading] = useState(false);
	const [integrationsError, setIntegrationsError] = useState<string | null>(
		null,
	);
	const [integrationsAdded, setIntegrationsAdded] = useState(false);
	const [tutorialOpen, setTutorialOpen] = useState(true);


	const completedOb = useMemo(() => {
		if (!user?.id) return new Set<string>();
		try {
			const raw = localStorage.getItem(`${LS_KEY}_${user.id}`);
			if (!raw) return new Set<string>();
			const done: string[] = JSON.parse(raw).completed ?? [];
			return new Set(done);
		} catch {
			return new Set<string>();
		}
	}, [user]);

	const profileComplete =
		!!profile?.company_name &&
		!!user?.email &&
		!!profile?.full_name &&
		!!profile?.website;

	const obSteps = [
		{
			label: 'Complete profile',
			done: profileComplete,
			href: '/dashboard/settings',
		},
		{
			label: 'Jurisdictions & programs',
			done: completedOb.has('jurisdictions') && completedOb.has('programs'),
			href: '/dashboard/onboarding',
		},
		{
			label: 'Define ideal client profile',
			done: completedOb.has('icp'),
			href: '/dashboard/onboarding',
		},
	];
	const obDone = obSteps.filter(s => s.done).length;

	const now = lastUpdated ?? 0;
	const sevenDaysAgo = now - 7 * 24 * 60 * 60 * 1000;
	const fortyEightHAgo = now - 48 * 60 * 60 * 1000;

	const newLeads7d = leads.filter(
		l => new Date(String(l['Submitted at'])).getTime() > sevenDaysAgo,
	).length;
	const hotAwaiting = leads.filter(
		l => l.tier === 'HOT' && l.leadStatus === 'New',
	).length;
	const activeLeads = leads.filter(l => l.leadStatus === 'Contacted').length;
	const hotUntouched = leads.filter(
		l =>
			l.tier === 'HOT' &&
			l.leadStatus === 'New' &&
			new Date(String(l['Submitted at'])).getTime() < fortyEightHAgo,
	).length;

	const firstName =
		profile?.full_name?.split(' ')[0] || profile?.company_name || 'there';

	const addForm = async () => {
		const trimmedId = newFormId.trim();
		if (!trimmedId || !user?.id) return;
		setIntegrationsLoading(true);
		setIntegrationsError(null);
		try {
			const { error } = await supabase
				.from('partner_forms')
				.insert({ partner_id: user.id, form_id: trimmedId, utm_content: '' });
			if (error) throw error;
			setNewFormId('');
			setIntegrationsAdded(true);
			await fetchUser();
		} catch (err) {
			const msg =
				err instanceof Error
					? err.message
					: err && typeof err === 'object' && 'message' in err
						? String((err as { message: unknown }).message)
						: 'Failed to add';
			setIntegrationsError(msg);
		} finally {
			setIntegrationsLoading(false);
		}
	};

	const removeForm = async (formId: string) => {
		if (!user?.id) return;
		try {
			const { error } = await supabase
				.from('partner_forms')
				.delete()
				.eq('partner_id', user.id)
				.eq('form_id', formId);
			if (error) throw error;
			await fetchUser();
		} catch {
			/* silent */
		}
	};

	return (
		<div className='min-h-screen bg-gray-50 px-8 py-8'>
			<div className='w-200 mx-auto'>
				{/* Greeting */}
				<div className='mb-8'>
					<h1 className='text-center text-3xl font-extrabold text-gray-900 mb-1.5'>
						Hello, {firstName}
					</h1>
					<p className='text-center text-sm text-gray-500'>
						{newLeads7d > 0
							? `${newLeads7d} new lead${newLeads7d !== 1 ? 's' : ''} this week${hotAwaiting > 0 ? ` · ${hotAwaiting} need${hotAwaiting === 1 ? 's' : ''} your attention today.` : '.'}`
							: 'Complete your setup to start receiving leads.'}
					</p>
				</div>

				{/* Onboarding card */}
				<div className='border border-gray-200 rounded-2xl p-6 mb-4 bg-white shadow-sm'>
					<div className='flex items-start justify-between mb-5'>
						<div>
							<p className='text-[11px] font-black uppercase tracking-widest text-green-500 mb-1'>
								Onboarding
							</p>
							<p className='text-base font-bold text-gray-900'>
								Finish your setup to sharpen lead matching
							</p>
						</div>
						<div className='text-right shrink-0 ml-6'>
							<p className='text-xs text-gray-400 font-medium mb-1.5'>
								{obDone} of {obSteps.length} complete
							</p>
							<div className='w-28 h-1.5 bg-gray-100 rounded-full overflow-hidden'>
								<div
									className='h-full rounded-full transition-all duration-500'
									style={{
										width: `${(obDone / obSteps.length) * 100}%`,
										background: '#111',
									}}
								/>
							</div>
						</div>
					</div>
					<div className='grid grid-cols-3 gap-3'>
						{obSteps.map((step, i) => {
							const isNext =
								!step.done && obSteps.slice(0, i).every(s => s.done);
							return (
								<div
									key={step.label}
									className={`flex items-center gap-3 p-3.5 rounded-xl border transition-all ${
										step.done
											? 'border-gray-100 bg-white hover:bg-gray-50 hover:border-gray-200'
											: isNext
												? 'border-black bg-white shadow-sm hover:shadow-md cursor-pointer'
												: 'border-gray-100 bg-gray-50 opacity-50'
									}`}
								>
									<div
										className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 text-xs font-bold ${
											step.done
												? 'bg-green-500 text-white'
												: isNext
													? 'bg-black text-white'
													: 'bg-gray-200 text-gray-400'
										}`}
									>
										{step.done ? '✓' : i + 1}
									</div>
									<div className='min-w-0'>
										<p className='text-xs font-semibold text-gray-900 leading-snug'>
											{step.label}
										</p>
										{step.done ? (
											<p className='text-[11px] text-green-500 font-medium mt-0.5'>
												Done
											</p>
										) : isNext ? (
											<Link
												href={step.href}
												className='text-[11px] text-gray-400 font-medium mt-0.5 block hover:text-black transition-colors'
											>
												Continue →
											</Link>
										) : null}
									</div>
								</div>
							);
						})}
					</div>
				</div>

				{/* Stats row */}
				<div className='grid grid-cols-4 gap-3 mb-4'>
					{[
						{
							label: 'NEW LEADS · 7D',
							value: newLeads7d,
							sub: newLeads7d > 0 ? 'This week' : 'No new leads yet',
							green: false,
						},
						{
							label: 'HOT · AWAITING CONTACT',
							value: hotAwaiting,
							sub: hotAwaiting > 0 ? 'Act today' : 'None pending',
							green: hotAwaiting > 0,
						},
						{
							label: 'ACTIVE LEADS',
							value: activeLeads,
							sub: activeLeads > 0 ? 'In progress' : 'None yet',
							green: false,
						},
						{
							label: 'TOTAL LEADS',
							value: leads.length,
							sub: 'All time',
							green: false,
						},
					].map(s => (
						<div
							key={s.label}
							className={`rounded-xl border p-4 shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md cursor-default ${s.green ? 'border-green-200 bg-green-50 hover:border-green-300' : 'border-gray-100 bg-white hover:border-gray-200'}`}
						>
							<p className='text-[10px] font-black uppercase tracking-wider text-gray-400 mb-2 leading-tight'>
								{s.label}
							</p>
							<p className='text-3xl font-extrabold text-gray-900 leading-none mb-1'>
								{loadingLeads || (loadError && !lastUpdated) ? '—' : s.value}
							</p>
							<p
								className={`text-[11px] font-medium ${s.green ? 'text-green-600' : 'text-gray-400'}`}
							>
								{loadingLeads ? 'Loading leads…' : (loadError && !lastUpdated) ? 'Leads unavailable' : s.sub}
							</p>
						</div>
					))}
				</div>

				{/* Alert banner */}
				{hotUntouched > 0 && (
					<div
						className='rounded-2xl mb-4 flex items-center justify-between px-5 py-4'
						style={{ background: '#0d0d0d' }}
					>
						<div className='flex items-center gap-3'>
							<div
								className='w-9 h-9 rounded-xl flex items-center justify-center shrink-0 text-sm'
								style={{ background: '#AAFF45' }}
							>
								⚡
							</div>
							<div>
								<p className='text-sm font-bold text-white'>
									{hotUntouched} hot lead{hotUntouched !== 1 ? 's' : ''}{' '}
									untouched for 48h+
								</p>
								<p
									className='text-xs mt-0.5'
									style={{ color: 'rgba(255,255,255,0.4)' }}
								>
									Lead value decays fast — reach out before they go cold.
								</p>
							</div>
						</div>
						<Link
							href='/dashboard/leads'
							className='shrink-0 ml-4 px-4 py-2 rounded-lg text-sm font-bold hover:opacity-90 transition-opacity whitespace-nowrap'
							style={{ background: '#AAFF45', color: '#000' }}
						>
							Review in Lead Feed →
						</Link>
					</div>
				)}

				{/* Tutorial block */}
				<div className='border border-[#E5E5E5] rounded-xl bg-white shadow-sm mb-4 overflow-hidden'>
					<button
						onClick={() => setTutorialOpen(o => !o)}
						className='w-full flex items-center justify-between px-5 py-4 cursor-pointer hover:bg-gray-50 transition-colors'
					>
						<div className='flex items-center gap-3'>
							<div className='w-8 h-8 rounded-lg bg-black flex items-center justify-center shrink-0'>
								<span className='text-[#AAFF45] text-sm font-black'>?</span>
							</div>
							<div className='text-left'>
								<p className='text-sm font-bold text-gray-900'>How it works</p>
								<p className='text-xs text-gray-400'>Quick start guide · 4 steps</p>
							</div>
						</div>
						<span className='text-gray-300 text-xs font-bold'>{tutorialOpen ? '▲' : '▼'}</span>
					</button>

					{tutorialOpen && (
						<div className='px-5 pb-5 border-t border-[#F0F0F0]'>
							<div className='grid grid-cols-4 gap-3 mt-4'>
								{[
									{
										step: '01',
										title: 'Connect your form',
										desc: 'Connect the Tally form ID provided by your FBS account manager to see its leads.',
										href: null,
									},
									{
										step: '02',
										title: 'Configure your ICP',
										desc: 'Set your jurisdictions, programs, and ideal client profile so our AI can score leads for you.',
										href: '/dashboard/onboarding',
									},
									{
										step: '03',
										title: 'Review lead scores',
										desc: 'Each lead gets a 0–100 score based on budget, timeline, and match to your ICP. HOT = top 20%.',
										href: '/dashboard/lead-scoring',
									},
									{
										step: '04',
										title: 'Act on hot leads',
										desc: 'Filter by HOT tier and contact within 48h. Lead value decays fast — speed is your edge.',
										href: '/dashboard/leads',
									},
								].map(item => (
									<div
										key={item.step}
										className='flex flex-col gap-2 p-4 rounded-xl border border-[#F0F0F0] bg-gray-50'
									>
										<span className='text-[10px] font-black tracking-widest text-gray-300'>
											STEP {item.step}
										</span>
										<p className='text-sm font-bold text-gray-900 leading-snug'>
											{item.title}
										</p>
										<p className='text-xs text-gray-400 leading-relaxed flex-1'>
											{item.desc}
										</p>
										{item.href && (
											<Link
												href={item.href}
												className='text-[11px] font-semibold text-black hover:underline mt-1'
											>
												Go →
											</Link>
										)}
									</div>
								))}
							</div>
						</div>
					)}
				</div>

				{/* Bottom row: Integration + Kristine */}
				<div className='flex gap-4 items-stretch'>
					{/* Integration block */}
					<div className='flex-1 border border-[#E5E5E5] rounded-xl p-4 bg-white shadow-sm flex flex-col gap-3'>
						<p className='text-[11px] font-bold uppercase tracking-wider text-gray-400'>
							Connected Forms
						</p>

						{forms.length > 0 && (
							<div className='space-y-2'>
								{forms.map(f => (
									<div
										key={f.form_id}
										className='rounded-lg border border-[#E5E5E5] bg-gray-50 px-3 py-2.5 flex items-center justify-between'
									>
										<div className='min-w-0'>
											<p className='text-xs font-semibold text-gray-900'>
												{FORM_NAMES[f.form_id] ?? formNames[f.form_id] ?? `Tally form ${f.form_id}`}
											</p>
											<p className='mt-0.5 text-xs text-gray-600'>
												{f.utm_content ? `Campaign: ${f.utm_content}` : 'Connected'}
											</p>
										</div>
										<button
											onClick={() => removeForm(f.form_id)}
											className='text-xs text-red-400 hover:text-red-600 transition-colors cursor-pointer ml-4 shrink-0'
										>
											Remove
										</button>
									</div>
								))}
							</div>
						)}

						<div className='mt-auto space-y-3'>
							<div>
								<label htmlFor='dashboard-tally-form' className='text-[11px] font-bold uppercase tracking-wider text-gray-500 block mb-1.5'>
									Tally form ID
								</label>
								<input
									className={inp}
									id='dashboard-tally-form'
									placeholder='Enter the ID from FBS'
									value={newFormId}
									onChange={e => setNewFormId(e.target.value)}
									onKeyDown={e => e.key === 'Enter' && addForm()}
								/>
							</div>

							<button
								onClick={addForm}
								disabled={integrationsLoading || !newFormId.trim()}
								className='px-4 py-2 bg-black text-white rounded-lg text-sm font-semibold hover:bg-gray-800 transition-colors disabled:opacity-40 cursor-pointer'
							>
								{integrationsLoading ? '...' : 'Add Integration'}
							</button>

							{integrationsError && (
								<p className='text-sm text-red-500'>{integrationsError}</p>
							)}

							{integrationsAdded && (
								<p className='text-xs text-green-600 font-medium'>✓ Form added</p>
							)}
						</div>
					</div>

					{/* Kristine card */}
					<div className='border border-gray-100 rounded-2xl p-5 w-72 shrink-0 flex flex-col bg-white shadow-sm'>
						<div className='flex items-center gap-3 mb-3'>
							<div
								className='w-10 h-10 rounded-full flex items-center justify-center text-xs font-extrabold shrink-0'
								style={{ background: '#AAFF45', color: '#000' }}
							>
								KA
							</div>
							<div>
								<p className='text-sm font-bold text-gray-900'>Kristine A.</p>
								<p className='text-xs text-gray-400'>
									Your FBS account manager
								</p>
							</div>
						</div>
						<p className='text-xs text-gray-500 leading-relaxed'>
							Questions about your leads or want to sharpen your ideal client
							profile? I&apos;m one message away.
						</p>
						<a
							href='mailto:kristine@fsummit.net'
							className='block w-full py-2 mt-auto border border-gray-200 rounded-lg text-sm font-semibold text-gray-900 hover:bg-black hover:text-white hover:border-black transition-all duration-150 cursor-pointer text-center'
						>
							Message Kristine
						</a>
					</div>
				</div>
			</div>
		</div>
	);
}
