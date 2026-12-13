import { allCountries } from 'country-telephone-data';

type Row = Record<string, unknown>;
export type Distribution = { answered: number; groups: { title: string; count: number }[] };
type Field = 'relocation' | 'pathway' | 'residency' | 'country' | 'income' | 'situation' | 'family';
type Profile = Record<Exclude<Field, 'pathway'>, string> & {
	pathways: string[];
	incorporation: string[];
	nationality: string;
	usStatus: 'us' | 'non-us' | '';
	combinedStatusQuestion: boolean;
	capital: string;
	score: number | null;
	call: string;
};
type PortraitDimension = { label: string; data: Distribution };

export interface AudienceSnapshot {
	event: string;
	submissions: number;
	averageScore: number | null;
	scored: number;
	hot: number;
	countryCount: number;
	statusAnswered: number;
	statusBasis: 'citizenship' | 'citizenship-or-residency' | 'mixed';
	calls: { recorded: number; completed: number };
	tiers: Distribution;
	distributions: Record<Field, Distribution>;
	portraits: { title: string; count: number; dimensions: PortraitDimension[] }[];
}

const formatRegion = new Intl.DisplayNames(['en'], { type: 'region' });
const countries = new Map<string, string>([['usa', 'United States'], ['u.s.', 'United States'], ['uk', 'United Kingdom']]);
for (const country of allCountries) {
	const label = formatRegion.of(country.iso2.toUpperCase()) ?? country.name;
	const names = [country.iso2, country.name, label, country.name.replace(/\s*\(.*\)$/, '')];
	for (const name of names) countries.set(name.toLowerCase(), label);
}
countries.set('united states of america', 'United States');

const fieldQuestions = {
	relocation: /^are you actively considering relocating within 12 months\b/i,
	pathway: /^(?:which .{1,60} pathway(?: or status)? (?:is most relevant|are you considering)|what (?:residency or citizenship|residency|citizenship) program(?:me)? is appealing to you)/i,
	incorporation: /^(?:if you would choo?se|which .{0,30}would you choose).{0,45}jurisdiction for incorporation\b/i,
	residency: /^(?:what is the status of your .{0,55}residency\b|do you have another country residency or citizenship\b)/i,
	income: /^what is your annual personal income\b/i,
	capital: /^what is your annual capital\b/i,
	nationality: /^what is your nationality\b/i,
	usStatus: /^are you a u\.?s\.? citizen\b(?!\s+or\s+resident)/i,
	usStatusCombined: /^are you a u\.?s\.? citizen or resident\b/i,
	situation: /^which best describes your situation\b/i,
	family: /^(?:will you|are you planning to|do you plan to).{0,30}relocat.{0,30}(?:alone|family)\b/i,
};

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
	return value.trim().replace(/^[^\p{L}\p{N}\p{Sc}]+/u, '');
}

function recordedAnswer(entries: [string, unknown][], question: RegExp): string {
	for (const [label, value] of entries) {
		if (question.test(label.trim())) {
			const text = answerText(value);
			if (text) return text;
		}
	}
	return '';
}

function knownAnswer(value: string, options: string[]): string {
	return options.find(option => option.toLowerCase() === value.toLowerCase()) ?? '';
}

function reportedCountry(row: Row, entries: [string, unknown][]): string {
	const direct = answerText(row["Respondent's country"]) || answerText(row.Country);
	const location = recordedAnswer(entries, /^where are you located now\b/i);
	for (const candidate of [direct, location, ...location.split(',').reverse().filter(part => part.trim().length > 2)]) {
		const country = countries.get(candidate.trim().toLowerCase());
		if (country) return country;
	}
	const usResidence = recordedAnswer(entries, /^do you currently live in the u\.s\./i);
	return /^full.time in the u\.s\.$/i.test(usResidence) ? 'United States' : '';
}

function financialBand(value: string) {
	return /^[\p{Sc}]?\s*\d[\d,.]*(?:\s*[kKmM])?(?:\s*(?:[–—-]|to)\s*[\p{Sc}]?\s*\d[\d,.]*(?:\s*[kKmM])?|\+)?$/u.test(value) ? value : '';
}

function optionLabels(entries: [string, unknown][], field: RegExp): string[] {
	const answer = entries.find(([label, value]) => field.test(label.trim()) && (answerText(value) || Array.isArray(value)))?.[1];
	const selected = Array.isArray(answer) ? answer : answerText(answer).split(/,\s+(?![^()]*\))/);
	return [...new Set(selected.map(answerText).filter(label =>
		label.length >= 2 && label.length <= 110 && !/@|https?:|[\d.+()-]{9,}/i.test(label),
	))];
}

function usStatus(value: string): Profile['usStatus'] {
	const normalized = value.replace(/\./g, '').trim().toLowerCase();
	if (['us citizen', 'us citizen or resident', 'non-us', 'non-us citizen'].includes(normalized)) {
		return normalized.startsWith('non') ? 'non-us' : 'us';
	}
	return '';
}

function toProfile(row: Row): Profile {
	const entries: [string, unknown][] = [
		...Object.entries(objectValue(row.Answers)).flatMap<[string, unknown]>(([key, value]) => (typeof value === 'string' || Array.isArray(value))
			? [[key, value]]
			: Object.entries(objectValue(value))),
		...Object.entries(row),
	];
	const get = (field: keyof typeof fieldQuestions) => recordedAnswer(entries, fieldQuestions[field]);
	const score = Number(row.Score);
	const citizenship = usStatus(get('usStatus'));
	return {
		relocation: knownAnswer(get('relocation'), ['Yes', 'Exploring']),
		pathways: optionLabels(entries, fieldQuestions.pathway),
		incorporation: optionLabels(entries, fieldQuestions.incorporation),
		residency: optionLabels(entries, fieldQuestions.residency)[0] ?? '',
		country: reportedCountry(row, entries),
		nationality: countries.get(get('nationality').toLowerCase()) ?? '',
		usStatus: citizenship || usStatus(get('usStatusCombined')),
		combinedStatusQuestion: !citizenship && Boolean(usStatus(get('usStatusCombined'))),
		income: financialBand(get('income')),
		capital: financialBand(get('capital')),
		situation: knownAnswer(get('situation'), ['Living as local resident', 'Living as an expat', 'Just traveling, but interested in residency programs']),
		family: knownAnswer(get('family'), ['Alone', 'With family', 'With my family', 'With spouse or partner', 'With children']),
		score: (typeof row.Score === 'number' || typeof row.Score === 'string' && row.Score.trim() !== '')
			&& Number.isFinite(score) && score >= 0 && score <= 100 ? score : null,
		call: answerText(objectValue(row['Call Status']).value ?? row['Call Status']).toLowerCase(),
	};
}

function distribution(values: string[], threshold = 5): Distribution {
	const counts = new Map<string, number>();
	for (const value of values) {
		if (value) counts.set(value, (counts.get(value) ?? 0) + 1);
	}
	const groups = [...counts].map(([title, count]) => ({ title, count }))
		.filter(group => group.count >= threshold)
		.sort((a, b) => b.count - a.count || a.title.localeCompare(b.title));
	return { answered: values.filter(Boolean).length, groups };
}

function selectionDistribution(selections: string[][]): Distribution {
	return { ...distribution(selections.flat()), answered: selections.filter(values => values.length > 0).length };
}

function tier(score: number): string {
	if (score >= 70) return 'Hot';
	if (score >= 50) return 'Warm';
	if (score >= 25) return 'Qualified';
	return 'Nurture';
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

	const profiles = [...rows.values()].map(toProfile);
	const scores = profiles.map(p => p.score).filter((score): score is number => score !== null);
	const get = (field: Exclude<Field, 'pathway'>, selection = profiles) => distribution(selection.map(profile => profile[field]));
	const pathway = selectionDistribution(profiles.map(profile => profile.pathways));
	const classified = profiles.filter(profile => profile.usStatus);
	const combined = classified.filter(profile => profile.combinedStatusQuestion).length;
	const statusBasis = combined === 0 ? 'citizenship' : combined === classified.length ? 'citizenship-or-residency' : 'mixed';
	const portraits = [
		{ status: 'us', title: statusBasis === 'citizenship' ? 'U.S. citizens' : 'U.S. citizens or residents' },
		{ status: 'non-us', title: statusBasis === 'citizenship' ? 'Non-U.S. citizens' : 'Non-U.S. responses' },
	].flatMap(({ status, title }) => {
		const members = classified.filter(profile => profile.usStatus === status);
		if (members.length < 5) return [];
		const nationality = distribution(members.map(profile => profile.nationality));
		const capital = distribution(members.map(profile => profile.capital));
		const programmes = selectionDistribution(members.map(profile => profile.pathways));
		const incorporation = selectionDistribution(members.map(profile => profile.incorporation));
		const readiness = distribution(members.map(profile =>
			profile.relocation === 'Yes' ? 'Considering a move within 12 months' : profile.relocation,
		));
		const dimensions = [
			{ label: 'Programme interest', data: programmes },
			{ label: 'Incorporation destinations', data: incorporation },
			{ label: 'Where they are now', data: get('country', members) },
			{ label: 'Relocation readiness', data: readiness },
			capital.groups.length
				? { label: 'Reported annual capital', data: capital }
				: { label: 'Reported annual personal income', data: get('income', members) },
			nationality.groups.length
				? { label: 'Reported nationality', data: nationality }
				: { label: 'Residency status', data: get('residency', members) },
		].filter(dimension => dimension.data.groups.length > 0);
		return [{ title, count: members.length, dimensions }];
	});

	return {
		event,
		submissions: profiles.length,
		averageScore: scores.length ? scores.reduce((sum, score) => sum + score, 0) / scores.length : null,
		scored: scores.length,
		hot: scores.filter(score => score >= 70).length,
		statusAnswered: classified.length,
		statusBasis,
		countryCount: new Set(profiles.map(profile => profile.country).filter(Boolean)).size,
		calls: {
			recorded: profiles.filter(profile => ['completed', 'failed', 'no answer', 'no-answer', 'voicemail'].includes(profile.call)).length,
			completed: profiles.filter(profile => profile.call === 'completed').length,
		},
		tiers: distribution(scores.map(tier), 1),
		distributions: {
			relocation: get('relocation'),
			pathway,
			residency: get('residency'),
			country: get('country'),
			income: get('income'),
			situation: get('situation'),
			family: get('family'),
		},
		portraits,
	};
}
