import { createClient } from '@supabase/supabase-js';

export const SUPABASE_URL = 'https://zepwytzdcjdzsfhfjetl.supabase.co';
export const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_a_5s1F-3Wd2LaTrCp9Fjdw_wfsFUtYb';

export const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);
