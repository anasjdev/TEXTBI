const { test, expect } = require('@playwright/test');

const landingPages = [
    '/youtube-banner-maker/',
    '/logo-maker/',
    '/text-behind-image/',
    '/gaming-youtube-banner-maker/',
    '/iphone-wallpaper-maker/',
    '/transparent-png-text-maker/'
];

const publishedPages = [
    ...landingPages,
    '/showcase/',
    '/guides/',
    '/guides/youtube-banner-size/',
    '/guides/transparent-logo/',
    '/guides/text-behind-image/',
    '/guides/wallpaper-with-text/',
    '/guides/image-filled-text/'
];

test('tool landing pages share a responsive branded layout and canonical metadata', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });

    for (const route of landingPages) {
        const response = await page.goto(route);
        expect(response && response.ok(), `${route} should load`).toBeTruthy();
        await expect(page.locator('.seo-hero')).toBeVisible();
        await expect(page.locator('.seo-brand')).toBeVisible();
        await expect(page.locator('h1')).toHaveCount(1);
        await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
            'href',
            `https://anasjdev.github.io/TEXTBI${route}`
        );
        await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
            'content',
            'index,follow,max-image-preview:large'
        );
        await expect(page.locator('.seo-cta')).toBeVisible();

        const pageWidths = await page.evaluate(() => ({
            viewport: document.documentElement.clientWidth,
            content: document.documentElement.scrollWidth
        }));
        expect(pageWidths.content, `${route} should not overflow on mobile`).toBeLessThanOrEqual(pageWidths.viewport);
    }
});

test('published pages have at most one breadcrumb entity and articles identify their content', async ({ page }) => {
    for (const route of publishedPages) {
        await page.goto(route);
        const entities = await page.locator('script[type="application/ld+json"]').evaluateAll((scripts) =>
            scripts.flatMap((script) => {
                const data = JSON.parse(script.textContent);
                return Array.isArray(data['@graph']) ? data['@graph'] : [data];
            })
        );

        expect(
            entities.filter((entity) => entity['@type'] === 'BreadcrumbList'),
            `${route} should not repeat breadcrumb structured data`
        ).toHaveLength(1);

        for (const article of entities.filter((entity) => entity['@type'] === 'Article')) {
            expect(article.mainEntityOfPage, `${route} article should identify its page`).toBeTruthy();
            expect(article.image, `${route} article should have an associated image`).toBeTruthy();
        }
    }

    await page.goto('/');
    const homeEntities = await page.locator('script[type="application/ld+json"]').evaluateAll((scripts) =>
        scripts.flatMap((script) => {
            const data = JSON.parse(script.textContent);
            return Array.isArray(data['@graph']) ? data['@graph'] : [data];
        })
    );
    expect(homeEntities.filter((entity) => entity['@type'] === 'SoftwareApplication')).toHaveLength(1);
});

test('sitemap lists the transparent text maker but excludes non-page resources', async ({ request }) => {
    const response = await request.get('/sitemap.xml');
    expect(response.ok()).toBeTruthy();
    const sitemap = await response.text();
    expect(sitemap).toContain('<loc>https://anasjdev.github.io/TEXTBI/transparent-png-text-maker/</loc>');
    expect(sitemap).not.toContain('<loc>https://anasjdev.github.io/TEXTBI/llms.txt</loc>');
});
