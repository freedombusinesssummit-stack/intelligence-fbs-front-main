import { create } from 'zustand';
import { mapLeads } from '@/lib/mapLeads';
import { Lead } from '@/layout/DashBoard/LeadsTable/LeadsTable';
import { ColumnId, DEFAULT_VISIBLE_COLUMNS } from '@/lib/columns';
import { storageGet, storageSet } from '@/lib/storage';
import { FORM_NAMES, LIBERTY_FORM_ID } from '@/lib/formNames';
import { supabase } from '@/lib/supabaseClient';
import { useUserStore, type PartnerForm } from '@/store/useUserStore';

const LEADS_API = 'https://intelligence-fbs-production-2b6f.up.railway.app/api/leads';

async function libertyAuthorization() {
	const { data: { session } } = await supabase.auth.getSession();
	if (!session?.access_token) throw new Error('Sign in to view Liberty leads.');
	return { Authorization: `Bearer ${session.access_token}` };
}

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
type Tier = 'ALL' | 'HOT' | 'WARM' | 'QUALIFIED' | 'NURTURE';

type LeadState = {
	leads: Lead[];
	demoLeads: Lead[];
	loading: boolean;
	leadError: string | null;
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
	setPartnerFormIds: (ids: string[]) => void;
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
	leadError: null,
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
	setPartnerFormIds: ids => set({ partnerFormIds: ids }),
	partnerForms: null,
	setPartnerForms: forms => set(state => ({
		partnerForms: forms,
		leads: state.leads.filter(lead => lead.formId !== LIBERTY_FORM_ID ||
			forms.some(form => form.form_id === LIBERTY_FORM_ID)),
	})),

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
		const { partnerForms, partnerFormIds } = get();
		const forms =
			partnerForms ??
			partnerFormIds?.map(id => ({ form_id: id, utm_content: '' }));

		if (!forms || forms.length === 0) {
			set({ leads: [], loading: false, leadError: null, lastUpdated: Date.now() });
			return;
		}

		set({ loading: true, leadError: null });
		const viewerId = useUserStore.getState().user?.id;
		const isCurrent = () => get().partnerForms === partnerForms &&
			get().partnerFormIds === partnerFormIds && useUserStore.getState().user?.id === viewerId;

		try {
			const results = await Promise.allSettled(
				forms.map(async ({ form_id, utm_content }) => {
					const url = `${LEADS_API}/form/${encodeURIComponent(form_id)}`;
					if (form_id === LIBERTY_FORM_ID) {
						const response = await fetch(url, { headers: await libertyAuthorization() });
						if (!response.ok) throw new Error('Liberty leads are unavailable.');
						const rows: Record<string, unknown>[] = await response.json();
						// Baserow row IDs are local to a table. Reserve the negative IDs for Liberty.
						return rows.map(row => ({ ...row, id: -Number(row.id), country: row.Country }));
					}

					const query = utm_content ? `?utm_content=${encodeURIComponent(utm_content)}` : '';
					const response = await fetch(url + query);
					if (!response.ok) throw new Error('Leads are unavailable.');
					return response.json() as Promise<Record<string, unknown>[]>;
				}),
			);

			if (!isCurrent()) return;
			const mapped = mapLeads(results.flatMap(result => result.status === 'fulfilled' ? result.value : []));
			const leadError = results.some(result => result.status === 'rejected') ? 'Some leads could not be loaded.' : null;
			set({ leads: mapped, leadError, lastUpdated: Date.now() });

			const formIds = Array.from(
				new Set(mapped.map(l => l.formId).filter((id): id is string => !!id)),
			);
			get().fetchFormNames(formIds);
		} finally {
			if (isCurrent()) set({ loading: false });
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
			const isLiberty = id < 0;
			const headers = {
				'Content-Type': 'application/json',
				...(isLiberty ? await libertyAuthorization() : {}),
			};
			const path = isLiberty ? `/form/${LIBERTY_FORM_ID}/${-id}/status` : `/${id}/status`;
			const response = await fetch(LEADS_API + path, {
				method: 'PATCH',
				headers,
				body: JSON.stringify({ status }),
			});
			if (!response.ok) throw new Error('Lead status could not be saved.');
		} catch (e) {
			console.error('❌ Failed to update status in DB', e);
			get().fetchLeads();
			if (id >= 0) get().fetchLeadsDemo();
		}
	},
}));
