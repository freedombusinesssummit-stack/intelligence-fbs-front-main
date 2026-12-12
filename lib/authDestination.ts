const DEFAULT_DESTINATION = '/dashboard';

export function dashboardDestination(next: string | null): string {
	if (!next) return DEFAULT_DESTINATION;

	const [path] = next.split(/[?#]/, 1);
	if (!/^\/dashboard(?:\/[a-zA-Z0-9_-]+)*\/?$/.test(path)) {
		return DEFAULT_DESTINATION;
	}

	return next;
}

export function authPageLink(
	page: '/login' | '/register' | '/welcome',
	next: string,
	setup = false,
): string {
	const params = new URLSearchParams();
	if (setup) params.set('setup', '1');
	if (next !== DEFAULT_DESTINATION) params.set('next', next);
	const query = params.toString();
	return query ? `${page}?${query}` : page;
}
