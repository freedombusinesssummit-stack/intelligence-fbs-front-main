'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabaseClient';
import type { AudienceSnapshot } from '@/lib/audiencePortraits';

type Result = { state: 'ready'; snapshot: AudienceSnapshot }
	| { state: 'unassigned' }
	| { error: string };

export default function IntelligencePage() {
	const [result, setResult] = useState<Result | null>(null);

	useEffect(() => {
		const controller = new AbortController();
		async function load() {
			try {
				const { data: { session } } = await supabase.auth.getSession();
				if (!session || controller.signal.aborted) return;
				const response = await fetch('/api/intelligence', {
					headers: { Authorization: `Bearer ${session.access_token}` },
					signal: controller.signal,
				});
				const next: Result = await response.json();
				if (!controller.signal.aborted) setResult(next);
			} catch {
				if (!controller.signal.aborted) setResult({ error: 'Could not load Audience Intelligence. Refresh to try again.' });
			}
		}

		void load();
		return () => controller.abort();
	}, []);

	const snapshot = result && 'state' in result && result.state === 'ready' ? result.snapshot : null;

	return (
		<div className='min-h-screen bg-white'>
			<div className='mx-auto max-w-4xl px-6 py-8 text-sm text-gray-700'>
				<h1 className='mb-3 text-2xl font-black text-gray-900'>Audience Intelligence</h1>
				<p className='mb-8 max-w-2xl text-sm leading-relaxed text-gray-600'>
					Explore audience groups based on survey responses from your assigned event.
				</p>

				<div aria-live='polite'>
					{!result && <p role='status'>Loading audience data…</p>}
					{result && 'error' in result && <p role='alert'>{result.error}</p>}
					{result && 'state' in result && result.state === 'unassigned' && (
						<p className='rounded-xl border border-gray-200 p-5'>Audience Intelligence is currently available to the FBS pilot account.</p>
					)}
				</div>

				{snapshot && (
					<>
						<div className='mb-6 rounded-xl border border-lime-200 bg-lime-50 p-4'>
							<p className='font-bold text-gray-900'>{snapshot.event}</p>
							<p className='mt-1 text-xs text-gray-700'>{snapshot.submissions} submissions in the event sample</p>
						</div>
						{!snapshot.questions.length && <p>There are no usable responses for audience portraits yet.</p>}
						{snapshot.questions.map(question => (
							<section key={question.key} className='mb-8' aria-labelledby={question.key}>
								<h2 id={question.key} className='font-bold text-gray-900'>{question.label}</h2>
								<p className='mt-1 mb-4 text-xs text-gray-600'>{question.answered} of {snapshot.submissions} submissions answered this question.</p>
								<div className='grid gap-4 sm:grid-cols-2'>
									{question.groups.map(group => {
										const share = Math.round(group.count / question.answered * 100);
										return (
											<article key={group.title} className='rounded-2xl border border-gray-200 p-5'>
												<h3 className='font-bold text-gray-900'>{group.title}</h3>
												<p className='mt-2 text-2xl font-black text-gray-900'>{group.count}</p>
												<p className='mt-1 text-xs text-gray-600'>{share}% of responses to this question</p>
												<progress value={group.count} max={question.answered} aria-label={`Share of responses: ${group.title}`} className='mt-3 h-2 w-full accent-lime-600' />
											</article>
										);
									})}
								</div>
								{!question.groups.length && <p>No group has enough responses to display.</p>}
							</section>
						))}
						{snapshot.questions.length > 0 && <p className='text-xs text-gray-600'>Portraits are shown for groups with at least five responses.</p>}
					</>
				)}
			</div>
		</div>
	);
}
