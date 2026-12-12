'use client';

import { create } from 'zustand';
import type { User } from '@supabase/supabase-js';
import { supabase } from '@/lib/supabaseClient';

type PartnerProfile = {
	id: string;
	company_name: string;
	website: string;
	full_name: string;
	role: string;
	country: string;
	bio: string;
	services: string[];
	jurisdictions: string[];
	nationality: string;
	budget: string;
	timeline: string;
	client_types: string[];
	plan: string;
	notify_daily: boolean;
};

export type PartnerForm = { form_id: string; utm_content: string };

type UserState = {
	user: User | null;
	profile: PartnerProfile | null;
	forms: PartnerForm[];
	loading: boolean;
	fetchUser: () => Promise<void>;
	logout: () => Promise<void>;
};

export const useUserStore = create<UserState>(set => ({
	user: null,
	profile: null,
	forms: [],
	loading: false,

	fetchUser: async () => {
		set({ loading: true });

		try {
			const {
				data: { user },
			} = await supabase.auth.getUser();

			if (!user) {
				set({ user: null, profile: null, forms: [] });
				return;
			}

			const [{ data: profile, error: profileError }, { data: forms, error: formsError }] =
				await Promise.all([
					supabase.from('partner_profiles').select('*').eq('id', user.id).single(),
					supabase.from('partner_forms').select('form_id, utm_content').eq('partner_id', user.id),
				]);

			if (profileError) console.error(profileError);
			if (formsError) console.error(formsError);

			const assignments = forms?.map((row: PartnerForm) => ({
				form_id: row.form_id,
				utm_content: row.utm_content ?? '',
			})) ?? [];
			const sameAssignments = (previous: PartnerForm[]) =>
				previous.length === assignments.length && assignments.every((form, index) =>
					form.form_id === previous[index].form_id && form.utm_content === previous[index].utm_content,
				);
			set(state => ({
				user,
				profile,
				forms: sameAssignments(state.forms) ? state.forms : assignments,
			}));
		} catch (e) {
			console.error(e);
		} finally {
			set({ loading: false });
		}
	},

	logout: async () => {
		await supabase.auth.signOut();
		set({ user: null, profile: null, forms: [] });
	},
}));
