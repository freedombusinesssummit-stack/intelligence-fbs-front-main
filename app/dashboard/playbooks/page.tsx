'use client';

import { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, BookOpen, FileText } from 'lucide-react';
import { supabase } from '@/lib/supabaseClient';
import { useUserStore } from '@/store/useUserStore';

const BUCKET = 'partner-playbooks';
const LINK_LIFETIME_SECONDS = 300;

type Playbook = {
	file: string;
	title: string;
	topic: string;
	description?: string;
	accent: string;
	driveUrl?: string;
};

const playbooks: Playbook[] = [
	{
		file: 'residency-follow-up-revenue-system.pdf',
		title: 'The Residency Follow-Up Revenue System',
		topic: 'Email & WhatsApp',
		description: 'A 60-day follow-up plan for turning event conversations into residency and relocation consultations.',
		accent: 'border-l-lime-500',
		driveUrl: 'https://drive.google.com/file/d/1Mwc-PCcE9tGqQK4zFLrrw3OLagFZXPz7/view?usp=drivesdk',
	},
	{
		file: 'partner-follow-up-playbook.pdf',
		title: 'The Partner Follow-Up Playbook',
		topic: 'Event leads',
		description: 'A system for scoring, segmenting, and following up with event leads across residency and relocation services.',
		accent: 'border-l-slate-500',
		driveUrl: 'https://drive.google.com/file/d/11-V21WcQEaBwNHtCFoknS7QSmmEm2eYr/view?usp=drivesdk',
	},
	{
		file: 'investment-migration-lead-acquisition.pdf',
		title: 'The Investment Migration Lead Acquisition Playbook',
		topic: 'Acquisition strategy',
		description: 'Ways for advisory firms to attract and qualify investment migration prospects beyond referrals.',
		accent: 'border-l-amber-400',
		driveUrl: 'https://drive.google.com/file/d/104Ea7pqJ4O-6MG-hWB6bgZHH_eUKhRyQ/view?usp=drivesdk',
	},
];

type Library = { userId: string; files: Set<string> };
type Reader = { userId: string; title: string; url: string };

export default function PlaybooksPage() {
	const userId = useUserStore(state => state.user?.id);
	const [library, setLibrary] = useState<Library | null>(null);
	const [reader, setReader] = useState<Reader | null>(null);
	const [opening, setOpening] = useState<Playbook['file'] | null>(null);
	const [error, setError] = useState<string | null>(null);
	const readerHeading = useRef<HTMLHeadingElement>(null);

	useEffect(() => {
		if (!userId) return;
		let current = true;
		async function loadFiles() {
			try {
				const { data } = await supabase.storage.from(BUCKET).list('', { limit: 100 });
				if (current && userId) setLibrary({ userId, files: new Set(data?.map(file => file.name).filter(name => name.toLowerCase().endsWith('.pdf'))) });
			} catch {
				if (current && userId) setLibrary({ userId, files: new Set() });
			}
		}

		void loadFiles();
		return () => { current = false; };
	}, [userId]);

	useEffect(() => {
		if (reader?.userId === userId) readerHeading.current?.focus();
	}, [reader, userId]);

	async function openPlaybook(playbook: Playbook) {
		if (!userId) return;
		setOpening(playbook.file);
		setError(null);
		try {
			const { data, error: signingError } = await supabase.storage.from(BUCKET)
				.createSignedUrl(playbook.file, LINK_LIFETIME_SECONDS);
			if (signingError || !data?.signedUrl) throw new Error('Playbook unavailable');
			setReader({ userId, title: playbook.title, url: data.signedUrl });
		} catch {
			setError('This PDF could not be opened. Try again or contact your FBS account manager.');
		} finally {
			setOpening(null);
		}
	}

	const available = library?.userId === userId ? library?.files : undefined;
	const activeReader = reader?.userId === userId ? reader : null;
	const listedFiles = new Set(playbooks.map(playbook => playbook.file));
	const addedPlaybooks: Playbook[] = [...(available ?? [])]
		.filter(file => !listedFiles.has(file))
		.map(file => ({
			file,
			title: file.slice(0, -4).replace(/[-_]+/g, ' '),
			topic: 'Partner guide',
			accent: 'border-l-gray-300',
		}));

	return (
		<div className='min-h-screen bg-white px-6 py-8 text-sm text-gray-700'>
			<div className='mx-auto max-w-4xl'>
				<header className='mb-6 max-w-2xl'>
					<h1 className='mb-3 text-2xl font-black text-gray-900'>Playbooks</h1>
					<p className='text-sm leading-relaxed text-gray-600'>
						Practical guides for FBS partners on lead follow-up, event outreach, and client acquisition.
					</p>
				</header>

				{error && <p role='alert' className='mb-5 text-sm text-red-800'>{error}</p>}

				<div className='grid gap-3 md:grid-cols-2 lg:grid-cols-3'>
					{[...playbooks, ...addedPlaybooks].map(playbook => {
						const isAvailable = available?.has(playbook.file);
						return (
							<article key={playbook.file} className={`flex min-w-0 flex-col gap-2 rounded-xl border border-l-4 border-gray-200 bg-white p-3.5 ${playbook.accent}`}>
								<div className='flex items-center justify-between gap-2'>
									<p className='text-[10px] font-black uppercase tracking-widest text-gray-600'>{playbook.topic}</p>
									<BookOpen size={16} aria-hidden='true' className='shrink-0 text-gray-500' />
								</div>
								<h2 className='text-sm font-bold text-gray-900'>{playbook.title}</h2>
								{playbook.description && <p className='text-xs leading-relaxed text-gray-600'>{playbook.description}</p>}

								<div className='mt-auto flex items-start pt-2'>
									{playbook.driveUrl ? (
										<a
											href={playbook.driveUrl}
											target='_blank'
											rel='noopener noreferrer'
											aria-label={`Open in Google Drive: ${playbook.title}`}
											className='inline-flex min-h-8 items-center gap-1.5 rounded-md border border-gray-200 px-2.5 py-1 text-xs font-bold text-gray-900 hover:bg-gray-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gray-900'
										>
											Open in Google Drive
											<ArrowUpRight size={13} aria-hidden='true' />
										</a>
									) : isAvailable ? (
										<button
											type='button'
											disabled={opening !== null}
											onClick={() => void openPlaybook(playbook)}
											aria-label={`Open PDF: ${playbook.title}`}
											className='flex items-center gap-2 rounded-md bg-gray-950 px-2.5 py-1.5 text-xs font-bold text-white hover:bg-gray-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gray-950 disabled:opacity-60'
										>
											<FileText size={15} aria-hidden='true' />
											{opening === playbook.file ? 'Opening PDF…' : 'Open PDF'}
										</button>
									) : (
										<p className='text-xs text-gray-600'>
											{userId && !available ? 'Checking availability…' : 'PDF not available yet'}
										</p>
									)}
								</div>
							</article>
						);
					})}
				</div>

				{activeReader && (
					<section className='mt-8 rounded-xl border border-gray-200 bg-white p-4 sm:p-6' aria-labelledby='playbook-reader'>
						<div className='mb-4 flex flex-wrap items-center justify-between gap-3'>
							<h2 ref={readerHeading} tabIndex={-1} id='playbook-reader' className='text-lg font-semibold text-gray-950'>
								{activeReader.title}
							</h2>
							<div className='flex items-center gap-4 text-sm'>
								<a href={activeReader.url} target='_blank' rel='noopener noreferrer' className='flex items-center gap-1 underline underline-offset-2'>
									Open in new tab <ArrowUpRight size={14} aria-hidden='true' />
								</a>
								<button type='button' onClick={() => setReader(null)} className='text-gray-700 underline underline-offset-2'>Close PDF</button>
							</div>
						</div>
						<iframe src={activeReader.url} title={activeReader.title} className='h-[65dvh] w-full rounded-md border border-gray-200' />
					</section>
				)}
			</div>
		</div>
	);
}
