export const ROUTES = {
	ROOT: {
		name: 'Transactions',
		path: '/',
	},
	BUDGETS: {
		name: 'Budgets',
		path: '/budgets',
	},
	SOURCES: {
		name: 'Sources',
		path: '/sources',
	},
	OVERVIEW: {
		name: 'Overview',
		path: '/overview',
	},
	PROFILE: {
		name: 'Profile',
		path: '/profile',
	},
	LOGIN: {
		name: 'Login',
		path: '/login',
	},
	REGISTER: {
		name: 'Register',
		path: '/register',
	},
};

export const navLinks = [ROUTES.OVERVIEW, ROUTES.ROOT, ROUTES.BUDGETS, ROUTES.SOURCES];

export const BACKEND_URL = process.env.BACKEND_URL || 'http://localhost:8080';

export const API = {
	ACCOUNTS: 'accounts',
	TRANSACTIONS: 'transactions',
	BUDGETS: 'budgets',
	SOURCES: 'sources',
};

export const COOKIE = {
	SESSION: process.env.SESSION_COOKIE || '__user_token',
	TIMEZONE: '__user_timezone',
};

export const HEADER_TZ_KEY = 'X-User-Timezone';

export const dateParams = (asOf?: string) => `asOf=${asOf}`;
