type Row = Record<string, unknown>;

const questionDefinitions = [
	{
		key: 'relocation',
		label: 'Relocation within 12 months',
		matches: /^are you actively considering relocating within 12 months\b/i,
		options: [
			{ match: /^yes$/i, title: 'Actively considering a move' },
			{ match: /^exploring$/i, title: 'Exploring relocation options' },
		],
	},
	{
		key: 'malta',
		label: 'Malta residency status',
		matches: /^what is the status of your malta residency\b/i,
		options: [
			{ match: /^exploring malta options$/i, title: 'Exploring Malta residency' },
			{ match: /^not yet$/i, title: 'No Malta residency yet' },
			{ match: /^already hold malta residency$/i, title: 'Already hold Malta residency' },
			{ match: /^malta application in process$/i, title: 'Malta application in process' },
		],
	},
] as const;

export interface AudienceSnapshot {
	event: string;
	submissions: number;
	questions: {
		key: string;
		label: string;
		answered: number;
		groups: { title: string; count: number }[];
	}[];
}

function objectValue(input: unknown): Row {
	if (typeof input === 'string') {
		try {
			input = JSON.parse(input);
		} catch {
			return {};
		}
	}
	return input && typeof input === 'object' && !Array.isArray(input) ? input as Row : {};
}

function answerText(value: unknown): string {
	if (typeof value !== 'string') return '';
	return value.replace(/^[^\p{L}\p{N}]+/u, '').trim();
}

function normalizedAnswer(row: Row, question: RegExp): string {
	const answers = objectValue(row.Answers);
	const entries = [
		...Object.entries(answers).flatMap<[string, unknown]>(([key, value]) => typeof value === 'string'
			? [[key, value]]
			: Object.entries(objectValue(value))),
		...Object.entries(row),
	];
	for (const [label, value] of entries) {
		if (question.test(label.trim())) {
			const text = answerText(value);
			if (text) return text;
		}
	}
	return '';
}

export function summarizeAudience(
	input: unknown[],
	scope: { form_id: string; utm_content: string | null },
	event: string,
): AudienceSnapshot {
	const rows = new Map<number, Row>();
	const content = scope.utm_content?.trim();
	for (const value of input) {
		const row = objectValue(value);
		if (typeof row.id !== 'number' || row['Form ID'] !== scope.form_id) continue;
		if (content && (objectValue(row.UTM).utm_content ?? row['UTM Content']) !== content) continue;
		rows.set(row.id, row);
	}
	const submissions = rows.size;

	const questions = questionDefinitions.flatMap(question => {
		const answers = [...rows.values()].map(row => normalizedAnswer(row, question.matches)).filter(Boolean);
		if (!answers.length) return [];

		const groups = question.options.map(option => ({
			title: option.title,
			count: answers.filter(answer => option.match.test(answer)).length,
		})).filter(group => group.count >= 5).sort((a, b) => b.count - a.count);

		return [{ key: question.key, label: question.label, answered: answers.length, groups }];
	});

	return { event, submissions, questions };
}
