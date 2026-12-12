import ExportButton from '@/components/ExportButton/ExportButton';
import LastUpdated from '@/components/LastUpdated/LastUpdated';
import ReloadButton from '@/components/ReloadButton/ReloadButton';
import SearchInput from '@/components/SearchInput/SearchInput';
import TopBarFilters from '@/components/TopbarFilters/TopbarFilters';
import ColumnsButton from '@/components/ColumnsButton/ColumnsButton';
import ProgramFilter from '@/components/ProgramFilter/ProgramFilter';
import JurisdictionFilter from '@/components/ProgramFilter/JurisdictionFilter';
import ProgrammeFilter from '@/components/ProgrammeFilter/ProgrammeFilter';
import IncorporationFilter from '@/components/IncorporationFilter/IncorporationFilter';
import UtmFilter from '@/components/UtmFilter/UtmFilter';
import FormFilter from '@/components/FormFilter/FormFilter';
import { useLeadStore, type Tier } from '@/store/leadStore';
import type { Lead } from '../LeadsTable/LeadsTable';

type Feed = {
	counts: Record<Tier, number>;
	visibleLeads: Lead[];
	total: number;
	hasFilters: boolean;
};

export default function TopBar({ feed }: { feed?: Feed }) {
	const resetFilters = useLeadStore(state => state.resetFeedFilters);

	return (
		<header className='shrink-0 space-y-3 border-b border-gray-200 bg-white px-4 py-3 sm:px-5'>
			<div className='flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1'>
				<h1 className='text-lg font-semibold text-gray-900'>Leads Feed</h1>
				{feed ? (
					<p className='text-sm text-gray-600 tabular-nums' aria-live='polite'>
						Showing <strong className='font-semibold text-gray-900'>{feed.visibleLeads.length}</strong> of {feed.total} assigned leads
					</p>
				) : <LastUpdated />}
			</div>
			<div className='flex flex-wrap items-center justify-end gap-2'>
				<div className='flex flex-wrap items-center gap-1.5'>
					<SearchInput />
					<ColumnsButton />
					<ExportButton visibleLeads={feed?.visibleLeads} />
					<ReloadButton />
				</div>
			</div>
			<TopBarFilters counts={feed?.counts} />
			<div className='flex flex-wrap items-center gap-1.5'>
				<FormFilter />
				{feed ? <JurisdictionFilter /> : <ProgramFilter />}
				<ProgrammeFilter residencyPrograms={Boolean(feed)} />
				<IncorporationFilter />
				{!feed && <UtmFilter />}
				{feed?.hasFilters && (
					<button type='button' onClick={resetFilters} className='min-h-8 rounded px-2 text-xs font-medium text-gray-700 underline decoration-gray-300 underline-offset-2 hover:text-gray-950 focus-visible:outline-2'>
						Reset filters
					</button>
				)}
			</div>
		</header>
	);
}
