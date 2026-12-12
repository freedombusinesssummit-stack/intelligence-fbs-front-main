'use client';

import { useShallow } from 'zustand/react/shallow';
import LeadsTable from '@/layout/DashBoard/LeadsTable/LeadsTable';
import TopBar from '@/layout/DashBoard/TopBar/TopBar';
import TableSkeleton from '@/components/TableSkeleton/TableSkeleton';
import { filterLeadFeed } from '@/lib/leadFilters';
import { useLeadStore } from '@/store/leadStore';
import { usePartnerLeads } from '@/hooks/usePartnerLeads';

export default function LeadFeedPage() {
	const preparing = usePartnerLeads();
	const { leads, filter, loading, loadError, lastUpdated, ...filters } = useLeadStore(useShallow(state => ({
		leads: state.leads,
		filter: state.filter,
		loading: state.loading,
		loadError: state.loadError,
		lastUpdated: state.lastUpdated,
		formExclude: state.formExclude,
		partnerFormIds: state.partnerFormIds,
		jurisdictionFilter: state.jurisdictionFilter,
		programmeFilter: state.programmeFilter,
		incorporationFilter: state.incorporationFilter,
		utmFilter: state.utmFilter,
		search: state.search,
	})));

	if (preparing || ((loading || !lastUpdated) && !loadError && !leads.length)) return <TableSkeleton />;

	const scopedLeads = filterLeadFeed(leads, filters);
	const counts = { ALL: scopedLeads.length, HOT: 0, WARM: 0, QUALIFIED: 0, NURTURE: 0 };
	for (const lead of scopedLeads) counts[lead.tier]++;
	const visibleLeads = filter === 'ALL' ? scopedLeads : scopedLeads.filter(lead => lead.tier === filter);
	const hasFilters = filter !== 'ALL' || Boolean(
		filters.partnerFormIds?.some(id => filters.formExclude.includes(id)) ||
		filters.jurisdictionFilter?.length || filters.programmeFilter?.length ||
		filters.incorporationFilter?.length || filters.utmFilter || filters.search.trim(),
	);

	return (
		<div className='flex h-dvh min-w-0 flex-col'>
			<TopBar feed={{ counts, visibleLeads, total: leads.length, hasFilters }} />
			{loadError && (
				<p role='alert' className='border-b border-red-100 bg-red-50 px-5 py-3 text-sm text-red-800'>
					{loadError}
				</p>
			)}
			<LeadsTable leads={visibleLeads} />
		</div>
	);
}
