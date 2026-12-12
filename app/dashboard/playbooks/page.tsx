'use client';

import { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, FileText } from 'lucide-react';
import { supabase } from '@/lib/supabaseClient';
import { useUserStore } from '@/store/useUserStore';

const BUCKET = 'partner-playbooks';
const LINK_LIFETIME_SECONDS = 300;

type Playbook = {
	file: string;
	title: string;
	topic: string;
	description?: string;
	theme: 'lime' | 'slate' | 'sand';
	tags: string[];
	driveUrl?: string;
};

const playbooks: Playbook[] = [
	{
		file: 'residency-follow-up-revenue-system.pdf',
		title: 'The Residency Follow-Up Revenue System',
		topic: '60-day',
		tags: ['Follow-up', 'Email + WhatsApp'],
		description: 'A 60-day follow-up plan for turning event conversations into residency and relocation consultations.',
		theme: 'lime',
		driveUrl: 'https://drive.google.com/file/d/1Mwc-PCcE9tGqQK4zFLrrw3OLagFZXPz7/view?usp=drivesdk',
	},
	{
		file: 'partner-follow-up-playbook.pdf',
		title: 'The Partner Follow-Up Playbook',
		topic: 'Events',
		tags: ['Follow-up', 'Events'],
		description: 'A system for scoring, segmenting, and following up with event leads across residency and relocation services.',
		theme: 'slate',
		driveUrl: 'https://drive.google.com/file/d/11-V21WcQEaBwNHtCFoknS7QSmmEm2eYr/view?usp=drivesdk',
	},
	{
		file: 'investment-migration-lead-acquisition.pdf',
		title: 'The Investment Migration Lead Acquisition Playbook',
		topic: 'Strategy',
		tags: ['Acquisition', 'Strategy'],
		description: 'Ways for advisory firms to attract and qualify investment migration prospects beyond referrals.',
		theme: 'sand',
		driveUrl: 'https://drive.google.com/file/d/104Ea7pqJ4O-6MG-hWB6bgZHH_eUKhRyQ/view?usp=drivesdk',
	},
];

const covers = {
	lime: 'border-t-[#65a30d] bg-linear-to-br from-[#f3fae6] via-[#e7f4d5] to-[#f8fcf1]',
	slate: 'border-t-[#64748b] bg-linear-to-br from-[#f4f7fa] via-[#e7edf3] to-[#f9fbfd]',
	sand: 'border-t-[#ea8c00] bg-linear-to-br from-[#fdf7ee] via-[#f9ecd9] to-[#fffaf3]',
};

const tagStyles: Record<string, string> = {
	'Follow-up': 'border-[#dcefc0] bg-[#f2fae6] text-[#3f6212]',
	Acquisition: 'border-[#fbe2c0] bg-[#fff6ea] text-[#8a4c00]',
};

const actionClass = 'mt-3 flex min-h-10 w-full items-center justify-center gap-2 rounded-[10px] bg-[#0e1012] px-3 py-2 text-center text-[13px] font-semibold text-white hover:bg-[#252a30] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gray-900 disabled:opacity-60';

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
			theme: 'slate',
			tags: [],
		}));

	const libraryPlaybooks = [...playbooks, ...addedPlaybooks];

	return (
		<div className='min-h-screen min-w-0 bg-white px-4 py-8 text-sm text-gray-700 sm:px-6 lg:px-10'>
			<div className='@container max-w-[850px]'>
				<header className='max-w-[660px]'>
					<h1 className='mb-3 text-[30px] leading-[1.15] font-bold tracking-tight text-[#0e1012]'>Playbooks</h1>
					<p className='text-[15px] leading-relaxed text-gray-700'>
						Practical guides for turning FBS leads into signed advisory clients, with follow-up sequences,
						segmentation logic, and acquisition strategies.{' '}
						<strong className='font-semibold text-[#0e1012]'>Open each PDF in Google Drive to read, download, or share it with your team.</strong>
					</p>
				</header>

				<div className='mt-7 mb-[18px] flex items-center gap-3 border-b border-gray-200 pb-3'>
					<p className='text-[11px] font-bold tracking-widest text-gray-600 uppercase'>Available now</p>
					<span className='rounded-full border border-gray-200 bg-gray-50 px-2.5 py-0.5 text-[11px] font-semibold text-gray-700'>
						{libraryPlaybooks.length} playbooks
					</span>
				</div>
				{error && <p role='alert' className='mb-4 text-sm text-red-800'>{error}</p>}

				<div className='grid gap-5 @min-[520px]:grid-cols-2 @min-[760px]:grid-cols-3'>
					{libraryPlaybooks.map(playbook => (
						<article key={playbook.file} className='flex min-w-0 flex-col overflow-hidden rounded-[14px] border border-gray-200 bg-white shadow-sm'>
							<div aria-hidden='true' className={`flex aspect-video min-h-32 flex-col justify-between gap-5 border-t-[3px] border-b border-b-gray-200 px-3.5 py-3 ${covers[playbook.theme]}`}>
								<p className='text-[9px] font-bold tracking-[0.16em] text-gray-700 uppercase'>
									Playbook · {playbook.topic}
								</p>
								<div className='flex items-end justify-between gap-3'>
									<p className='max-w-[13em] text-[15px] leading-tight font-bold tracking-tight text-[#0e1012]'>{playbook.title}</p>
									<span className='grid size-5 shrink-0 place-items-center rounded-md bg-[#0e1012] text-[8px] font-bold text-lime-300'>FI</span>
								</div>
							</div>

							<div className='flex flex-1 flex-col p-4'>
								{playbook.tags.length > 0 && (
									<ul className='mb-2 flex flex-wrap gap-1.5' aria-label='Topics'>
										{playbook.tags.map(tag => (
											<li key={tag} className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-1 text-[9px] font-bold tracking-widest uppercase ${tagStyles[tag] ?? 'border-gray-200 bg-gray-50 text-gray-700'}`}>
												<span aria-hidden='true' className='size-1 rounded-full bg-current' />
												{tag}
											</li>
										))}
									</ul>
								)}
								<h2 className='mb-1.5 text-[15px] leading-snug font-bold tracking-tight text-[#0e1012]'>{playbook.title}</h2>
								{playbook.description && <p className='mb-4 text-[13px] leading-normal text-gray-700'>{playbook.description}</p>}

								<div className='mt-auto border-t border-gray-200 pt-3'>
									<p className='text-xs text-gray-600'>PDF{playbook.driveUrl && ' · Google Drive'}</p>
									{playbook.driveUrl ? (
										<a
											href={playbook.driveUrl}
											target='_blank'
											rel='noopener noreferrer'
											aria-label={`Open in Google Drive: ${playbook.title}`}
											className={actionClass}
										>
											<ArrowUpRight size={14} aria-hidden='true' className='shrink-0 text-lime-300' />
											Open in Google Drive
										</a>
									) : available?.has(playbook.file) ? (
										<button
											type='button'
											disabled={opening !== null}
											onClick={() => void openPlaybook(playbook)}
											aria-label={`Open PDF: ${playbook.title}`}
											className={actionClass}
										>
											<FileText size={14} aria-hidden='true' className='shrink-0 text-lime-300' />
											{opening === playbook.file ? 'Opening PDF…' : 'Open PDF'}
										</button>
									) : (
										<p className='mt-2 text-xs text-gray-600'>
											{userId && !available ? 'Checking availability…' : 'PDF not available yet'}
										</p>
									)}
								</div>
							</div>
						</article>
					))}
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
