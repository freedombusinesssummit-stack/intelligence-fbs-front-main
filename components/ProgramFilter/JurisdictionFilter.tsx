'use client';

import { useMemo } from 'react';
import { useLeadStore } from '@/store/leadStore';
import { applyFormExclude, formatJurisdiction, getLeadJurisdictions } from '@/lib/leadFilters';
import MultiSelectFilter from '@/components/MultiSelectFilter/MultiSelectFilter';

export default function JurisdictionFilter() {
	const leads = useLeadStore(state => state.leads);
	const excludedForms = useLeadStore(state => state.formExclude);
	const selected = useLeadStore(state => state.jurisdictionFilter);
	const setSelected = useLeadStore(state => state.setJurisdictionFilter);
	const options = useMemo(() =>
		[...new Set([
			...(selected ?? []),
			...applyFormExclude(leads, excludedForms).flatMap(getLeadJurisdictions),
		])].sort(), [leads, excludedForms, selected]);

	return (
		<MultiSelectFilter
			label='Jurisdiction'
			options={options}
			labels={Object.fromEntries(options.map(name => [name, formatJurisdiction(name)]))}
			selected={selected}
			onChange={setSelected}
		/>
	);
}
