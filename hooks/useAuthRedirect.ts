'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { authPageLink, dashboardDestination } from '@/lib/authDestination';
import { supabase } from '@/lib/supabaseClient';

export const useAuthRedirect = () => {
	const router = useRouter();

	useEffect(() => {
		const checkUser = async () => {
			const { data } = await supabase.auth.getSession();

			if (!data.session) {
				const { pathname, search } = window.location;
				router.replace(authPageLink('/login', dashboardDestination(pathname + search)));
			}
		};

		checkUser();
	}, [router]);
};
