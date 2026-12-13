import { createClient } from '@supabase/supabase-js';
import { NextResponse } from 'next/server';
import { summarizeAudience } from '@/lib/audiencePortraits';
import { FORM_NAMES } from '@/lib/formNames';
import { SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY } from '@/lib/supabaseClient';

const LEADS_API = 'https://intelligence-fbs-production-2b6f.up.railway.app/api/leads/form/';
const headers = { 'Cache-Control': 'private, no-store' };

function reply(body: object, status = 200) {
	return NextResponse.json(body, { status, headers });
}

export async function GET(request: Request) {
	const token = request.headers.get('authorization')?.match(/^Bearer (\S+)$/i)?.[1];
	if (!token) return reply({ error: 'Sign in to view Audience Intelligence.' }, 401);

	try {
		const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
			global: { headers: { Authorization: `Bearer ${token}` } },
			auth: { autoRefreshToken: false, persistSession: false },
		});

		const { data: { user }, error: identityError } = await supabase.auth.getUser(token);
		if (identityError || !user) return reply({ error: 'Sign in to view Audience Intelligence.' }, 401);

		// Pilot assignments come from server configuration. Partner-editable
		// form links cannot grant access to Intelligence.
		if (user.id !== process.env.FBS_INTELLIGENCE_PILOT_USER_ID) return reply({ state: 'unassigned' });

		const configured = process.env.FBS_INTELLIGENCE_PILOT_FORM_IDS ?? process.env.FBS_INTELLIGENCE_PILOT_FORM_ID ?? '';
		const allowed = [...new Set(configured.split(',').map(id => id.trim()).filter(id => /^[a-zA-Z0-9]+$/.test(id)))];
		if (!allowed.length) return reply({ state: 'unassigned' });

		const requested = new URL(request.url).searchParams.get('event');
		const formId = requested ?? allowed[0];
		if (!allowed.includes(formId)) return reply({ error: 'This event is outside your access.' }, 403);

		const events = allowed.map(id => ({ id, name: FORM_NAMES[id] ?? 'Event audience' }));

		const scope = { form_id: formId, utm_content: null };

		const url = new URL(encodeURIComponent(scope.form_id), LEADS_API);

		const response = await fetch(url, { cache: 'no-store', signal: AbortSignal.timeout(15000) });
		if (!response.ok) return reply({ error: 'Lead data is temporarily unavailable.' }, 502);
		const rows: unknown = await response.json();
		if (!Array.isArray(rows)) return reply({ error: 'Lead data is temporarily unavailable.' }, 502);

		const snapshot = summarizeAudience(rows, scope, FORM_NAMES[scope.form_id] ?? 'Your assigned event');
		return reply({ state: 'ready', snapshot, events, eventId: formId });
	} catch {
		return reply({ error: 'Audience Intelligence is temporarily unavailable.' }, 503);
	}
}
