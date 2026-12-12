import { create } from 'zustand';
import { mapLeads } from '@/lib/mapLeads';
import { Lead } from '@/layout/DashBoard/LeadsTable/LeadsTable';
import { ColumnId, DEFAULT_VISIBLE_COLUMNS } from '@/lib/columns';
import { storageGet, storageSet } from '@/lib/storage';
import { FORM_NAMES } from '@/lib/formNames';
import type { PartnerForm } from '@/store/useUserStore';

type SortField =
	| 'name'
	| 'tier'
	| 'score'
	| 'program'
	| 'timeline'
	| 'leadStatus'
	| 'status'
	| 'date';
type SortOrder = 'default' | 'asc' | 'desc';
export type Tier = 'ALL' | Lead['tier'];

type LeadState = {
	leads: Lead[];
	demoLeads: Lead[];
	loading: boolean;
	loadError: string | null;
	lastUpdated: number | null;
	search: string;
	setSearch: (value: string) => void;

	filter: Tier;
	setFilter: (filter: Tier) => void;

	sortField: SortField | null;
	sortOrder: SortOrder;
	setSort: (field: SortField) => void;

	visibleColumns: ColumnId[];
	toggleColumn: (id: ColumnId) => void;
	resetColumns: () => void;

	jurisdictionFilter: string[] | null;
	setJurisdictionFilter: (v: string[] | null) => void;
	resetFeedFilters: () => void;

	programFilter: string[] | null;
	setProgramFilter: (v: string[] | null) => void;

	programmeFilter: string[] | null;
	setProgrammeFilter: (v: string[] | null) => void;

	incorporationFilter: string[] | null;
	setIncorporationFilter: (v: string[] | null) => void;

	utmFilter: string | null;
	setUtmFilter: (v: string | null) => void;

	// Opt-out model: all forms are included by default, this lists the ones the user
	// unchecked. Keeps newly-appearing forms included automatically without extra wiring.
	formExclude: string[];
	setFormExclude: (v: string[]) => void;

	formNames: Record<string, string>;
	fetchFormNames: (formIds: string[]) => Promise<void>;

	partnerFormIds: string[] | null;
	partnerForms: PartnerForm[] | null;
	setPartnerForms: (forms: PartnerForm[]) => void;

	fetchLeads: () => Promise<void>;
	fetchLeadsDemo: () => Promise<void>;
	updateLeadStatus: (id: number, status: Lead['leadStatus']) => Promise<void>;
};

export const useLeadStore = create<LeadState>((set, get) => ({
	leads: [],
	demoLeads: [],
	loading: false,
	loadError: null,
	lastUpdated: null,
	filter: 'ALL',

	search: '',
	setSearch: value => set({ search: value }),

	sortField: null,
	sortOrder: 'default',
	setFilter: filter => set({ filter }),

	visibleColumns: storageGet<ColumnId[]>('fbs_vc7') ?? DEFAULT_VISIBLE_COLUMNS,

	toggleColumn: id =>
		set(state => {
			const next = state.visibleColumns.includes(id)
				? state.visibleColumns.filter(c => c !== id)
				: [...state.visibleColumns, id];
			storageSet('fbs_vc7', next);
			return { visibleColumns: next };
		}),

	resetColumns: () => {
		storageSet('fbs_vc7', DEFAULT_VISIBLE_COLUMNS);
		set({ visibleColumns: DEFAULT_VISIBLE_COLUMNS });
	},

	jurisdictionFilter: storageGet<string[]>('fbs_jurisdiction'),
	setJurisdictionFilter: value => {
		storageSet('fbs_jurisdiction', value);
		set({ jurisdictionFilter: value });
	},

	resetFeedFilters: () => {
		const state = get();
		state.setFormExclude([]);
		state.setJurisdictionFilter(null);
		state.setProgrammeFilter(null);
		state.setIncorporationFilter(null);
		state.setUtmFilter(null);
		set({ search: '', filter: 'ALL' });
	},

	programFilter: storageGet<string[]>('fbs_pf'),
	setProgramFilter: v => {
		storageSet('fbs_pf', v);
		set({ programFilter: v });
	},

	programmeFilter: storageGet<string[]>('fbs_pmf'),
	setProgrammeFilter: v => {
		storageSet('fbs_pmf', v);
		set({ programmeFilter: v });
	},

	incorporationFilter: storageGet<string[]>('fbs_incf'),
	setIncorporationFilter: v => {
		storageSet('fbs_incf', v);
		set({ incorporationFilter: v });
	},

	utmFilter: storageGet<string>('fbs_uf'),
	setUtmFilter: v => {
		storageSet('fbs_uf', v);
		set({ utmFilter: v });
	},

	formExclude: storageGet<string[]>('fbs_form_exclude') ?? [],
	setFormExclude: v => {
		storageSet('fbs_form_exclude', v);
		set({ formExclude: v });
	},

	// v2 key: earlier build cached failed lookups as `id -> id` forever, masking manual overrides.
	formNames: storageGet<Record<string, string>>('fbs_form_names_v2') ?? {},
	fetchFormNames: async formIds => {
		const { formNames } = get();
		// Only re-check ids we don't already have a real name for — unresolved ids are
		// deliberately NOT cached below, so they get retried (e.g. once FORM_NAMES or
		// the Tally key is filled in) instead of getting stuck showing the raw id.
		const missing = Array.from(new Set(formIds)).filter(id => id && !formNames[id]);
		if (missing.length === 0) return;

		const resolved = await Promise.all(
			missing.map(async (id): Promise<readonly [string, string] | null> => {
				// Manual override (lib/formNames.ts) always wins and skips the network call.
				if (FORM_NAMES[id]) return [id, FORM_NAMES[id]];

				try {
					const res = await fetch(`/api/tally/${id}`);
					if (!res.ok) return null;
					const data = await res.json();
					return typeof data.name === 'string' && data.name && data.name !== id
						? [id, data.name]
						: null;
				} catch {
					return null;
				}
			}),
		);

		const found = resolved.filter((e): e is readonly [string, string] => e !== null);
		if (found.length === 0) return;

		set(state => {
			const next = { ...state.formNames, ...Object.fromEntries(found) };
			storageSet('fbs_form_names_v2', next);
			return { formNames: next };
		});
	},

	partnerFormIds: null,
	partnerForms: null,
	setPartnerForms: forms => set({
		partnerForms: forms,
		partnerFormIds: [...new Set(forms.map(form => form.form_id))],
		leads: [],
		lastUpdated: null,
		loadError: null,
	}),

	setSort: field => {
		const { sortField, sortOrder } = get();
		if (sortField === field) {
			if (sortOrder === 'default') set({ sortOrder: 'asc' });
			else if (sortOrder === 'asc') set({ sortOrder: 'desc' });
			else set({ sortField: null, sortOrder: 'default' });
		} else {
			set({ sortField: field, sortOrder: 'asc' });
		}
	},

	fetchLeads: async () => {
		const { partnerForms } = get();
		if (!partnerForms) return;

		if (partnerForms.length === 0) {
			set({ leads: [], lastUpdated: Date.now(), loading: false, loadError: null });
			return;
		}

		set({ loading: true, loadError: null });

		try {
			const results = await Promise.all(
				partnerForms.map(async ({ form_id, utm_content }) => {
					const url = new URL(`https://intelligence-fbs-production-2b6f.up.railway.app/api/leads/form/${encodeURIComponent(form_id)}`);
					if (utm_content) url.searchParams.set('utm_content', utm_content);
					const response = await fetch(url);
					if (!response.ok) throw new Error('Lead feed request failed');
					const rows: unknown = await response.json();
					if (!Array.isArray(rows)) throw new Error('Invalid lead feed response');
					return rows;
				}),
			);

			if (get().partnerForms !== partnerForms) return;

			const uniqueRows = [...new Map(mapLeads(results.flat()).map(lead => [lead.id, lead])).values()];
			set({ leads: uniqueRows, lastUpdated: Date.now() });
			void get().fetchFormNames(partnerForms.map(form => form.form_id));
		} catch {
			if (get().partnerForms === partnerForms) {
				set({ loadError: 'Could not load leads. Try refreshing the feed.' });
			}
		} finally {
			if (get().partnerForms === partnerForms) set({ loading: false });
		}
	},

	fetchLeadsDemo: async () => {
		set({ loading: true });
		try {
			const res = await fetch(
				'https://intelligence-fbs-production-2b6f.up.railway.app/api/leads/demo',
			);
			const data = await res.json();
			set({ demoLeads: mapLeads(data), lastUpdated: Date.now() });
		} finally {
			set({ loading: false });
		}
	},

	updateLeadStatus: async (id: number, status: Lead['leadStatus']) => {
		set(state => ({
			leads: state.leads.map(lead =>
				lead.id === id ? { ...lead, leadStatus: status } : lead,
			),
			demoLeads: state.demoLeads.map(lead =>
				lead.id === id ? { ...lead, leadStatus: status } : lead,
			),
		}));

		try {
			await fetch(
				`https://intelligence-fbs-production-2b6f.up.railway.app/api/leads/${id}/status`,
				{
					method: 'PATCH',
					headers: { 'Content-Type': 'application/json' },
					body: JSON.stringify({ status }),
				},
			);
		} catch (e) {
			console.error('❌ Failed to update status in DB', e);
			get().fetchLeads();
			get().fetchLeadsDemo();
		}
	},
}));
