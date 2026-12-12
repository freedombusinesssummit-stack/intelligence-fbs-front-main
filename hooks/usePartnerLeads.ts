'use client';

import { useEffect } from 'react';
import { useLeadStore } from '@/store/leadStore';
import { useUserStore } from '@/store/useUserStore';

export function usePartnerLeads() {
	const user = useUserStore(state => state.user);
	const forms = useUserStore(state => state.forms);
	const loadingUser = useUserStore(state => state.loading);
	const fetchUser = useUserStore(state => state.fetchUser);
	const assignedForms = useLeadStore(state => state.partnerForms);

	useEffect(() => {
		void fetchUser();
	}, [fetchUser]);

	useEffect(() => {
		if (!user || loadingUser || assignedForms === forms) return;
		const { setPartnerForms, fetchLeads } = useLeadStore.getState();
		setPartnerForms(forms);
		void fetchLeads();
	}, [user, forms, assignedForms, loadingUser]);

	return loadingUser || !user || assignedForms !== forms;
}
