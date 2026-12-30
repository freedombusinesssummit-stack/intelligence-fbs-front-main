'use client';

import { useEffect } from 'react';
import LeadsTable from '@/layout/DashBoard/LeadsTable/LeadsTable';
import Stat from '@/layout/DashBoard/Stat/Stat';
import TopBar from '@/layout/DashBoard/TopBar/TopBar';
import TableSkeleton from '@/components/TableSkeleton/TableSkeleton';
import { useLeadStore } from '@/store/leadStore';
import { useUserStore } from '@/store/useUserStore';

export default function LeadFeedPage() {
	const {
		fetchLeads,
		loading: leadsLoading,
		leadError,
		setPartnerFormIds,
		setPartnerForms,
	} = useLeadStore();
	const { fetchUser, loading: userLoading, forms } = useUserStore();

	useEffect(() => {
		fetchUser();
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, []);

	useEffect(() => {
		setPartnerFormIds(forms.map(f => f.form_id));
		setPartnerForms(forms);
		fetchLeads();
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [forms]);

	if (userLoading || leadsLoading) return <TableSkeleton />;

	return (
		<div>
			<TopBar />
			{leadError && (
				<p role="alert" className="px-4 py-2 text-sm text-red-700">{leadError}</p>
			)}
			<Stat />
			<LeadsTable />
		</div>
	);
}
