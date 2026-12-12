'use client';

import { useMemo } from 'react';
import { useLeadStore } from '@/store/leadStore';
import { applyFormExclude, canonicalProgramme, formatProgramme, getLeadProgrammeInterests, uniqueSorted } from '@/lib/leadFilters';
import MultiSelectFilter from '@/components/MultiSelectFilter/MultiSelectFilter';
import { Briefcase } from 'lucide-react';

export default function ProgrammeFilter({ residencyPrograms = false }: { residencyPrograms?: boolean }) {
	const leads = useLeadStore(s => s.leads);
	const formExclude = useLeadStore(s => s.formExclude);
	const programmeFilter = useLeadStore(s => s.programmeFilter);
	const setProgrammeFilter = useLeadStore(s => s.setProgrammeFilter);

	const options = useMemo(
		() => uniqueSorted([
			...(programmeFilter ?? []),
			...applyFormExclude(leads, formExclude).flatMap(lead => residencyPrograms ? getLeadProgrammeInterests(lead) : [lead.programme]),
		].map(canonicalProgramme)),
		[leads, formExclude, programmeFilter, residencyPrograms],
	);

	return (
		<MultiSelectFilter
			label={residencyPrograms ? 'Residency Programs' : 'Programme'}
			singleLine
			icon={Briefcase}
			options={options}
			labels={Object.fromEntries(options.map(name => [name, formatProgramme(name)]))}
			selected={programmeFilter?.map(canonicalProgramme) ?? null}
			onChange={setProgrammeFilter}
		/>
	);
}
