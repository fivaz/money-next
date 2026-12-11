import { test, expect } from '@playwright/test';

test('should navigate to the login page', async ({ page }) => {
	// Start from the index page (the baseURL is used here)
	await page.goto('/login');

	// The new page should contain an h1 with "About Page"
	await expect(page.locator('h2')).toContainText('Sign in to your account');
});

test.beforeEach(async ({ page, request }) => {
	// 1. Get the custom token from your Spring Boot setup endpoint
	const response = await request.post('http://localhost:8080/api/test/setup-user');
	const { customToken } = await response.json();

	// 2. Go to a blank page on your app
	await page.goto('/');

	// 3. Manually trigger Firebase sign-in using the token (bypassing the popup)
	await page.evaluate(async (token) => {
		// This assumes 'window.firebaseAuth' is accessible or you import the auth instance
		const { getAuth, signInWithCustomToken } = await import(
			'https://www.gstatic.com/firebasejs/10.0.0/firebase-auth.js'
		);
		const auth = getAuth();
		await signInWithCustomToken(auth, token);
	}, customToken);
});
