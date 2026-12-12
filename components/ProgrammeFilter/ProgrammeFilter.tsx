'use client';

import { useMemo } from 'react';
import { useLeadStore } from '@/store/leadStore';
import { applyFormExclude, canonicalProgramme, formatProgramme, uniqueSorted } from '@/lib/leadFilters';
import MultiSelectFilter from '@/components/MultiSelectFilter/MultiSelectFilter';
import { Briefcase } from 'lucide-react';

export default function ProgrammeFilter() {
	const leads = useLeadStore(s => s.leads);
	const formExclude = useLeadStore(s => s.formExclude);
	const programmeFilter = useLeadStore(s => s.programmeFilter);
	const setProgrammeFilter = useLeadStore(s => s.setProgrammeFilter);

	const options = useMemo(
		() => uniqueSorted([
			...(programmeFilter ?? []),
			...applyFormExclude(leads, formExclude).map(lead => lead.programme),
		].map(canonicalProgramme)),
		[leads, formExclude, programmeFilter],
	);

	return (
		<MultiSelectFilter
			label='Programme'
			icon={Briefcase}
			options={options}
			labels={Object.fromEntries(options.map(name => [name, formatProgramme(name)]))}
			selected={programmeFilter?.map(canonicalProgramme) ?? null}
			onChange={setProgrammeFilter}
		/>
	);
}
