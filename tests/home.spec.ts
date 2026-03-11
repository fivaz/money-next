import { test, expect } from '@playwright/test';

test('should navigate to the login page', async ({ page }) => {
	// Start from the index page (the baseURL is used here)
	await page.goto('/login');

	// The new page should contain an h1 with "About Page"
	await expect(page.locator('h2')).toContainText('Sign in to your account');
});
