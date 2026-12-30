// Manual fallback for Tally form names.
// If you don't have (or can't get) a Tally API key, leave TALLY_API_KEY empty
// in .env.local and list your form IDs -> display names here instead.
//
// Example:
// export const FORM_NAMES: Record<string, string> = {

// 	xX4jrr: 'Malta Summit 2026',
// };

export const LIBERTY_FORM_ID = 'zEej5M';

export const FORM_NAMES: Record<string, string> = {
	[LIBERTY_FORM_ID]: 'Liberty · Italy or Portugal?',
	'0QYd09': 'Freedom Business Summit 2026: Malta Event Edition 🇲🇹',
	xX4jrr: 'Freedom Business Summit 2026: USA Edition 🇺🇸',
	lbGzdv: 'SJF - Portugal Live Workshop',
	q42MeO: 'Freedom Business Summit 2026: Caribbean & US Edition'
};
