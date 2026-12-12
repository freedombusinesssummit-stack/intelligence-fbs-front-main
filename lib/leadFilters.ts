import type { Lead } from '@/layout/DashBoard/LeadsTable/LeadsTable';

// Leads whose form was unchecked in the Form filter — shared by every other filter's
// option list and by the stats bar, so unchecking a form there cascades everywhere.
export function applyFormExclude(leads: Lead[], formExclude: string[]): Lead[] {
	if (formExclude.length === 0) return leads;
	return leads.filter(l => !(l.formId && formExclude.includes(l.formId)));
}

export function getLeadPrograms(lead: Lead): string[] {
	if (lead.programs && lead.programs.length > 0) return lead.programs;
	if (lead.program && lead.program !== '—') return [lead.program];
	return [];
}

export function getLeadProgram(lead: Lead): string | null {
	const ps = getLeadPrograms(lead);
	return ps[0] ?? null;
}

const MPRP = 'Malta Permanent Residence Programme (MPRP)';
const MPRP_NAMES = /^(?:mprp|malta permanent residenc(?:e|y) programme(?: \(mprp\))?)$/i;
const FLAG_EMOJI = /[\u{1F1E6}-\u{1F1FF}]/u;

export function canonicalProgramme(value: string): string {
	const name = value.replace(/[\u{1F1E6}-\u{1F1FF}]/gu, '').trim();
	return MPRP_NAMES.test(name) ? MPRP : value;
}

// Canonical aliases: maps normalized location name → canonical key
const LOCATION_ALIASES: Record<string, string> = {
	dubai: 'uae',
	'abu dhabi': 'uae',
	'united arab emirates': 'uae',
	'the uae': 'uae',
	'united states': 'usa',
	'united states of america': 'usa',
	america: 'usa',
	'the us': 'usa',
	'united kingdom': 'uk',
	england: 'uk',
	'great britain': 'uk',
	britain: 'uk',
};

export function normalizeProgram(s: string): string {
	const stripped = s
		.replace(/[\u{1F1E6}-\u{1F1FF}]/gu, '') // strip flag emoji pairs
		.replace(/^get\s+residency\s+in\s+/i, '')
		.replace(/^i\s+want\s+(to\s+get\s+)?residency\s+(in\s+)?/i, '')
		.replace(/^residency\s+in\s+/i, '')
		.replace(/\s+/g, ' ')
		.trim()
		.toLowerCase();
	return MPRP_NAMES.test(stripped) ? 'mprp' : (LOCATION_ALIASES[stripped] ?? stripped);
}

// Higher score = preferred display label
function scoreProgram(s: string): number {
	let score = 0;
	if (/[\u{1F1E6}-\u{1F1FF}]/u.test(s)) score += 10; // has flag emoji
	if (/^get\s+residency/i.test(s)) score -= 8; // filler prefix
	if (/^i\s+want/i.test(s)) score -= 8;
	if (/^residency\s+in\s+/i.test(s)) score -= 4;
	score -= s.length * 0.05; // prefer shorter
	return score;
}

export function uniqueSorted(values: (string | null | undefined)[]): string[] {
	const filtered = values.filter((v): v is string => !!v && v !== '—');
	const seen = new Map<string, string>();
	for (const v of filtered) {
		const key = normalizeProgram(v);
		if (!seen.has(key)) {
			seen.set(key, v);
		} else {
			const existing = seen.get(key)!;
			if (scoreProgram(v) > scoreProgram(existing)) seen.set(key, v);
		}
	}
	return [...seen.values()].sort();
}


const JURISDICTIONS: Record<string, [string, RegExp]> = {
	'Antigua and Barbuda': ['AG', /\bantigua\b/i],
	Australia: ['AU', /\baustralia\b/i],
	Canada: ['CA', /\bcanada\b/i],
	Cyprus: ['CY', /\bcyprus\b/i],
	Dominica: ['DM', /\bdominica\b/i],
	France: ['FR', /\bfrance\b/i],
	Greece: ['GR', /\bgreece\b|\bgreek\b/i],
	Grenada: ['GD', /\bgrenada\b/i],
	Italy: ['IT', /\bitaly\b|\bitalian\b/i],
	Malta: ['MT', /\b(?:malta|maltese|mprp|mein)\b/i],
	'New Zealand': ['NZ', /\bnew zealand\b/i],
	Panama: ['PA', /\bpanama\b/i],
	Portugal: ['PT', /\bportugal\b|\bportuguese\b/i],
	'Saint Kitts and Nevis': ['KN', /\b(?:st\.?|saint) kitts\b/i],
	'Saint Lucia': ['LC', /\b(?:st\.?|saint) lucia\b/i],
	Singapore: ['SG', /\bsingapore\b/i],
	Spain: ['ES', /\bspain\b|\bspanish\b/i],
	Turkey: ['TR', /\b(?:turkey|türkiye|turkish)\b/i],
	UAE: ['AE', /\b(?:uae|united arab emirates|dubai|abu dhabi)\b/i],
	UK: ['GB', /\b(?:uk|united kingdom)\b/i],
	USA: ['US', /\b(?:usa|united states|eb[- ]?5|us green card|us residency|us citizenship|us visa)\b/i],
};

function jurisdictionsIn(answers: string[]): string[] {
	return Object.entries(JURISDICTIONS)
		.filter(([, [, pattern]]) => answers.some(answer => pattern.test(answer)))
		.map(([name]) => name);
}

function jurisdictionFlag(name: string): string {
	const code = JURISDICTIONS[name]?.[0];
	return code ? String.fromCodePoint(...[...code].map(letter => 0x1f1e6 + letter.charCodeAt(0) - 65)) : '';
}

export function formatJurisdiction(name: string): string {
	return [jurisdictionFlag(name), name].filter(Boolean).join(' ');
}

export function formatProgramme(value: string): string {
	const name = canonicalProgramme(value);
	if (FLAG_EMOJI.test(name)) return name;
	const flags = jurisdictionsIn([name]).map(jurisdictionFlag);
	return [...flags, name].join(' ');
}

export function getLeadJurisdictions(lead: Pick<Lead, 'programme' | 'residency'>): string[] {
	return jurisdictionsIn([lead.programme, ...lead.residency]);
}

export function getLeadProgrammeInterests(lead: Pick<Lead, 'programme' | 'residency'>): string[] {
	return [lead.programme, ...lead.residency].filter(value => value && value !== '—');
}

type FeedFilters = {
	formExclude: string[];
	partnerFormIds: string[] | null;
	jurisdictionFilter: string[] | null;
	programmeFilter: string[] | null;
	incorporationFilter: string[] | null;
	search: string;
};

// Tier is applied after this scope so each tier button keeps its full count.
export function filterLeadFeed(leads: Lead[], filters: FeedFilters): Lead[] {
	const allowedForms = new Set(filters.partnerFormIds);
	const jurisdictions = new Set(filters.jurisdictionFilter);
	const programmes = new Set(filters.programmeFilter?.map(normalizeProgram));
	const incorporations = new Set(filters.incorporationFilter?.map(normalizeProgram));
	const query = filters.search.trim().toLowerCase();

	return applyFormExclude(leads, filters.formExclude).filter(lead => {
		if (!lead.formId || !allowedForms.has(lead.formId)) return false;
		if (jurisdictions.size && !getLeadJurisdictions(lead).some(value => jurisdictions.has(value))) return false;
		if (programmes.size && !getLeadProgrammeInterests(lead).some(value => programmes.has(normalizeProgram(value)))) return false;
		if (incorporations.size && !lead.incorporation.some(value => incorporations.has(normalizeProgram(value)))) return false;
		return !query || [lead.name, lead.country, lead.programme, ...lead.residency, lead.status]
			.join(' ').toLowerCase().includes(query);
	});
}
