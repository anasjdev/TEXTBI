const { test, expect } = require('@playwright/test');
const fs = require('node:fs');
const path = require('node:path');

test('favorite styles persist and their shortcut applies the preset', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('tab', { name: 'Logo' }).click();

    const favoriteButton = page.getByRole('button', { name: 'Add Sunset Glow to favorites' });
    await favoriteButton.focus();
    await page.keyboard.press('Space');
    await expect(page.getByRole('button', { name: 'Remove Sunset Glow from favorites' })).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByRole('button', { name: 'Apply favorite style Sunset Glow' })).toBeVisible();

    await page.reload();
    await page.getByRole('tab', { name: 'Logo' }).click();
    await expect(page.getByRole('button', { name: 'Remove Sunset Glow from favorites' })).toHaveAttribute('aria-pressed', 'true');
    await page.getByRole('button', { name: 'Apply favorite style Sunset Glow' }).click();
    await expect(page.locator('.design-preset[data-preset="sunset"]')).toHaveClass(/active/);
});

test('canvas zoom and layer visibility and lock controls work', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Zoom canvas in' }).click();
    await expect(page.locator('#canvasZoomValue')).toHaveText('110%');
    await page.getByRole('button', { name: 'Fit canvas' }).click();
    await expect(page.locator('#canvasZoomValue')).toHaveText('100%');

    await page.getByRole('button', { name: 'Hide Title' }).click();
    await expect(page.locator('#textBehind')).toBeHidden();
    await page.getByRole('button', { name: 'Show Title' }).click();
    await expect(page.locator('#textBehind')).toBeVisible();

    await page.getByRole('button', { name: 'Lock Title' }).click();
    await expect(page.getByRole('button', { name: 'Unlock Title' })).toBeVisible();
    await page.getByRole('button', { name: 'Unlock Title' }).click();
});

test('text typography, effects, layer actions, and undo/redo work together', async ({ page }) => {
    await page.goto('/?mode=logo');
    await page.locator('#textInput').fill('ORBIT');
    await page.locator('#applyText').click();
    expect(await page.locator('#textBehind').evaluate((node) => node.textContent.replace(/\s/g, ''))).toBe('ORBIT');

    await page.locator('#fontFamily').selectOption('Georgia, serif');
    expect(await page.locator('#textBehind').evaluate((node) => node.style.fontFamily)).toBe('Georgia, serif');
    await page.locator('#textSize').evaluate((input) => {
        input.value = '148';
        input.dispatchEvent(new Event('input', { bubbles: true }));
    });
    await expect(page.locator('#textBehind')).toHaveCSS('font-size', '148px');
    await page.locator('#layerFillMode').selectOption('gradient');
    await page.locator('#layerFillColor').evaluate((input) => {
        input.value = '#ff0000';
        input.dispatchEvent(new Event('input', { bubbles: true }));
    });
    await page.locator('#layerGradientEnd').evaluate((input) => {
        input.value = '#0000ff';
        input.dispatchEvent(new Event('input', { bubbles: true }));
    });
    await expect(page.locator('#textPart1')).toHaveClass(/layer-fill-gradient/);
    expect(await page.locator('#textPart1').evaluate((part) => part.style.backgroundImage)).toContain('linear-gradient');

    await page.locator('#layerStrokeWidth').evaluate((input) => {
        input.value = '4';
        input.dispatchEvent(new Event('input', { bubbles: true }));
    });
    expect(await page.locator('#textBehind').evaluate((node) => node.style.webkitTextStrokeWidth)).toBe('4px');
    await page.locator('#layerShadowToggle').uncheck();
    await expect(page.locator('#textBehind')).toHaveCSS('text-shadow', 'none');
    await page.locator('#layerShadowToggle').check();
    await expect(page.locator('#textBehind')).not.toHaveCSS('text-shadow', 'none');
    await page.locator('#backgroundMode').selectOption('gradient');
    await expect(page.locator('#backgroundGradientColorControl')).toBeVisible();

    await page.getByRole('button', { name: 'Add text layer' }).click();
    await page.locator('#textInput').fill('Accent');
    await page.locator('#applyText').click();
    await page.getByRole('button', { name: 'Duplicate selected layer' }).click();
    const layerNamesBeforeReorder = await page.locator('.layer-list-item .layer-select').allTextContents();
    expect(layerNamesBeforeReorder.length).toBe(4);
    expect(layerNamesBeforeReorder[3]).toContain('Accent');
    await page.getByRole('button', { name: 'Move layer backward' }).click();
    const layerNamesAfterReorder = await page.locator('.layer-list-item .layer-select').allTextContents();
    expect(layerNamesAfterReorder[2]).toContain('Text copy — Accent');

    await page.getByRole('button', { name: 'Delete selected layer' }).click();
    await expect(page.locator('.layer-list-item')).toHaveCount(3);
    await page.getByRole('button', { name: 'Undo' }).click();
    await expect(page.locator('.layer-list-item')).toHaveCount(4);
    await expect(page.getByRole('button', { name: 'Redo' })).toBeEnabled();
    await page.getByRole('button', { name: 'Redo' }).click();
    await expect(page.locator('#editorStatus')).toHaveText('Redid the change.');
    await expect(page.locator('.layer-list-item')).toHaveCount(3);
});

test('canvas zoom stays inside its scroll area and saved designs reopen from the library', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto('/');
    await page.getByLabel('Selected layer text').fill('MY DESIGN');
    await page.getByRole('button', { name: 'Apply' }).click();
    await page.getByRole('button', { name: 'Zoom canvas in' }).click();
    const zoomBounds = await page.evaluate(() => {
        const stage = document.querySelector('#canvasStage');
        const canvas = document.querySelector('#screenshotContainer');
        return {
            widthRatio: canvas.getBoundingClientRect().width / stage.clientWidth,
            pageOverflow: document.documentElement.scrollWidth > document.documentElement.clientWidth,
            stageCanScroll: stage.scrollWidth > stage.clientWidth
        };
    });
    expect(zoomBounds.widthRatio).toBeGreaterThan(1);
    expect(zoomBounds.stageCanScroll).toBe(true);
    expect(zoomBounds.pageOverflow).toBe(false);

    await page.getByRole('button', { name: 'Save design to library' }).click();
    await expect(page.locator('#editorStatus')).toContainText('Saved “MY DESIGN”');
    await page.reload();
    await page.getByRole('button', { name: 'Open saved designs library' }).click();
    await expect(page.locator('.library-card')).toHaveCount(1);
    await expect(page.locator('.library-card h3')).toHaveText('MY DESIGN');
    await expect(page.locator('.library-card-preview')).toHaveAttribute('src', /^data:image\/png;base64,/);

    page.once('dialog', (dialog) => dialog.accept('Campaign art'));
    await page.getByRole('button', { name: 'Rename', exact: true }).click();
    await expect(page.locator('.library-card h3')).toHaveText('Campaign art');
    await page.getByRole('button', { name: 'Open', exact: true }).click();
    await expect(page.locator('#editorView')).toBeVisible();
    await expect(page.getByLabel('Selected layer text')).toHaveValue('MY DESIGN');
    await page.getByRole('button', { name: 'Open saved designs library' }).click();
    page.once('dialog', (dialog) => dialog.accept());
    await page.getByRole('button', { name: 'Delete', exact: true }).click();
    await expect(page.locator('#libraryEmpty')).toBeVisible();
});

test('toolbar labels stay separated and zoomed canvas can be panned', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto('/');
    const toolbarButtons = await page.locator('#editorView .editor-toolbar button:visible').evaluateAll((buttons) =>
        buttons.map((button) => {
            const rect = button.getBoundingClientRect();
            return { left: rect.left, right: rect.right, top: rect.top, bottom: rect.bottom };
        })
    );
    expect(toolbarButtons.length).toBeGreaterThan(5);
    for (let first = 0; first < toolbarButtons.length; first += 1) {
        for (let second = first + 1; second < toolbarButtons.length; second += 1) {
            const a = toolbarButtons[first];
            const b = toolbarButtons[second];
            const overlaps = a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
            expect(overlaps, `toolbar buttons ${first} and ${second} should not overlap`).toBe(false);
        }
    }

    await page.getByRole('button', { name: 'Zoom canvas in' }).click();
    const initialScroll = await page.locator('#canvasStage').evaluate((stage) => stage.scrollLeft);
    const bounds = await page.locator('#screenshotContainer').boundingBox();
    const stageBounds = await page.locator('#canvasStage').boundingBox();
    const dragStartX = Math.max(bounds.x, stageBounds.x) + 12;
    await page.mouse.move(dragStartX, bounds.y + 12);
    await page.mouse.down();
    await page.mouse.move(dragStartX - 40, bounds.y + 12);
    await page.mouse.up();
    await expect.poll(() => page.locator('#canvasStage').evaluate((stage) => stage.scrollLeft)).toBeGreaterThan(initialScroll);

    await page.setViewportSize({ width: 390, height: 844 });
    await page.reload();
    const mobileToolbar = await page.evaluate(() => ({
        height: document.querySelector('.editor-toolbar').getBoundingClientRect().height,
        viewport: document.documentElement.clientWidth,
        pageWidth: document.documentElement.scrollWidth,
        buttons: Array.from(document.querySelectorAll('.editor-toolbar button'))
            .filter((button) => button.getClientRects().length > 0)
            .map((button) => {
            const rect = button.getBoundingClientRect();
            return { left: rect.left, right: rect.right, top: rect.top, bottom: rect.bottom };
        })
    }));
    expect(mobileToolbar.height).toBeLessThanOrEqual(120);
    expect(mobileToolbar.pageWidth).toBeLessThanOrEqual(mobileToolbar.viewport);
    for (let first = 0; first < mobileToolbar.buttons.length; first += 1) {
        for (let second = first + 1; second < mobileToolbar.buttons.length; second += 1) {
            const a = mobileToolbar.buttons[first];
            const b = mobileToolbar.buttons[second];
            const overlaps = a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
            expect(overlaps, `mobile toolbar buttons ${first} and ${second} should not overlap`).toBe(false);
        }
    }
});

test('logo PNG transparency and JPEG background match their previews', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('tab', { name: 'Logo' }).click();
    await page.locator('#backgroundMode').selectOption('transparent');
    await page.getByRole('button', { name: 'Export Image', exact: true }).click();
    await expect(page.locator('#exportDescription')).toContainText('PNG · 1,024 × 1,024 px · transparent background');

    const png = await page.locator('#exportPreview').evaluate(async (image) => {
        const blob = await fetch(image.src).then((response) => response.blob());
        const bitmap = await createImageBitmap(blob);
        const canvas = document.createElement('canvas');
        canvas.width = 1;
        canvas.height = 1;
        const context = canvas.getContext('2d');
        context.drawImage(bitmap, 0, 0);
        return {
            mime: blob.type,
            width: bitmap.width,
            height: bitmap.height,
            cornerAlpha: context.getImageData(0, 0, 1, 1).data[3]
        };
    });
    expect(png).toEqual({ mime: 'image/png', width: 1024, height: 1024, cornerAlpha: 0 });

    await page.locator('#exportFormat').selectOption('image/jpeg');
    await expect(page.locator('#exportDescription')).toContainText('JPEG · 1,024 × 1,024 px · white background for JPEG');
    await page.waitForFunction(() => !document.querySelector('#finalDownloadBtn').disabled);
    const jpeg = await page.locator('#exportPreview').evaluate(async (image) => {
        const blob = await fetch(image.src).then((response) => response.blob());
        const bitmap = await createImageBitmap(blob);
        const canvas = document.createElement('canvas');
        canvas.width = 1;
        canvas.height = 1;
        const context = canvas.getContext('2d');
        context.drawImage(bitmap, 0, 0);
        return {
            mime: blob.type,
            width: bitmap.width,
            height: bitmap.height,
            cornerAlpha: context.getImageData(0, 0, 1, 1).data[3]
        };
    });
    expect(jpeg).toEqual({ mime: 'image/jpeg', width: 1024, height: 1024, cornerAlpha: 255 });
});

test('social fallback links promote TextBI without implying the local design is hosted', async ({ page }) => {
    await page.addInitScript(() => {
        Object.defineProperty(navigator, 'canShare', { configurable: true, value: () => false });
        Object.defineProperty(navigator, 'share', { configurable: true, value: () => Promise.resolve() });
        Object.defineProperty(navigator, 'clipboard', {
            configurable: true,
            value: {
                writeText: (text) => {
                    window.__copiedShareText = text;
                    return Promise.resolve();
                }
            }
        });
    });
    await page.goto('/?mode=logo');
    await page.getByLabel('Selected layer text').fill('Orbit mark');
    await page.getByRole('button', { name: 'Apply' }).click();
    await page.locator('#downloadBtn').click();
    await page.getByRole('button', { name: 'Share', exact: true }).click();

    await expect(page.locator('#shareLinksPanel')).toBeVisible();
    await expect(page.locator('#shareCaptionInput')).toHaveValue('Check out this design I made with TextBI! What do you think?');
    await expect(page.locator('#shareLinksPanel')).toContainText('They cannot attach this locally saved image');
    await expect(page.locator('#shareXLink .share-x-mark')).toHaveText('X');
    await expect(page.locator('#shareXLink .share-x-mark')).toBeVisible();
    await expect(page.locator('#shareXLink .share-x-mark').evaluate((mark) => getComputedStyle(mark).color))
        .resolves.toBe('rgb(255, 255, 255)');
    await expect(page.locator('#shareFacebookLink i')).toHaveClass(/fa-facebook-f/);
    await expect(page.locator('#shareXLink')).toHaveAttribute('aria-label', 'Share on X');

    await page.locator('#shareCaptionInput').fill('Look what I made! Let me know what you think.');
    await expect(page.locator('#shareMessagePreview')).toContainText('Look what I made!');
    const xLink = new URL(await page.locator('#shareXLink').getAttribute('href'));
    expect(xLink.hostname).toBe('twitter.com');
    expect(xLink.searchParams.get('url')).toBe('https://anasjdev.github.io/TEXTBI/?mode=logo');
    expect(xLink.searchParams.get('text')).toBe('Look what I made! Let me know what you think.');
    await expect(page.locator('#shareFacebookLink')).toHaveAttribute('target', '_blank');
    await expect(page.locator('#shareFacebookLink')).toHaveAttribute('rel', 'noopener noreferrer');
    await expect(page.locator('.share-platform')).toHaveCount(7);
    const emailLink = page.locator('#shareEmailLink');
    const emailUrl = new URL(await emailLink.getAttribute('href'));
    expect(emailUrl.protocol).toBe('mailto:');
    expect(emailUrl.searchParams.get('subject')).toBe('A design I made with TextBI');
    expect(emailUrl.searchParams.get('body')).toContain('Look what I made! Let me know what you think.');
    expect(emailUrl.searchParams.get('body')).toContain('https://anasjdev.github.io/TEXTBI/?mode=logo');
    await expect(emailLink).toHaveAttribute('target', '_blank');
    await expect(emailLink).toHaveAttribute('rel', 'noopener noreferrer');
    await expect(page.locator('#shareLinksPanel')).toContainText('if none is configured, copy the caption');
    await emailLink.evaluate((link) => link.addEventListener('click', (event) => {
        event.preventDefault();
        window.__emailShareClick = link.href;
    }, { once: true }));
    await emailLink.click();
    expect(await page.evaluate(() => window.__emailShareClick)).toBe(emailUrl.href);

    await page.getByRole('button', { name: 'Copy caption and TextBI link' }).click();
    await expect(page.locator('#shareFeedback')).toHaveText('Message and TextBI link copied.');
    const copiedText = await page.evaluate(() => window.__copiedShareText);
    expect(copiedText).toContain('Look what I made! Let me know what you think.');
    expect(copiedText).toContain('https://anasjdev.github.io/TEXTBI/?mode=logo');
});

test('export modal only dismisses after a complete backdrop tap or its close button', async ({ page }) => {
    for (const viewport of [
        { width: 1280, height: 900 },
        { width: 390, height: 844 }
    ]) {
        await page.setViewportSize(viewport);
        await page.goto('/');
        await page.getByRole('button', { name: 'Export Image', exact: true }).click();
        await expect(page.locator('#exportOverlay')).toHaveClass(/active/);

        const popup = await page.locator('.export-popup').boundingBox();
        await page.mouse.move(popup.x + popup.width / 2, popup.y + popup.height / 2);
        await page.mouse.down();
        await page.mouse.move(4, 4);
        await page.mouse.up();
        await expect(page.locator('#exportOverlay')).toHaveClass(/active/);

        if (viewport.width < 500) {
            await page.evaluate(() => {
                const popup = document.querySelector('.export-popup');
                const overlay = document.querySelector('#exportOverlay');
                const bounds = popup.getBoundingClientRect();
                const pointer = { pointerId: 7, pointerType: 'touch', button: 0, bubbles: true };
                popup.dispatchEvent(new PointerEvent('pointerdown', {
                    ...pointer,
                    clientX: bounds.left + bounds.width / 2,
                    clientY: bounds.top + bounds.height / 2
                }));
                overlay.dispatchEvent(new PointerEvent('pointerup', {
                    ...pointer,
                    clientX: 4,
                    clientY: 4
                }));
            });
            await expect(page.locator('#exportOverlay')).toHaveClass(/active/);
        }

        await page.mouse.click(4, 4);
        await expect(page.locator('#exportOverlay')).not.toHaveClass(/active/);

        await page.getByRole('button', { name: 'Export Image', exact: true }).click();
        await page.getByRole('button', { name: /Cancel/ }).click();
        await expect(page.locator('#exportOverlay')).not.toHaveClass(/active/);
    }
});

test('native share sends the generated image file, not the preview mockup', async ({ page }) => {
    await page.addInitScript(() => {
        Object.defineProperty(navigator, 'canShare', {
            configurable: true,
            value: (data) => Array.isArray(data.files) && data.files.length === 1
        });
        Object.defineProperty(navigator, 'share', {
            configurable: true,
            value: (data) => {
                const file = data.files[0];
                window.__sharedDesign = {
                    title: data.title,
                    text: data.text,
                    fileName: file.name,
                    fileType: file.type,
                    fileSize: file.size
                };
                return Promise.resolve();
            }
        });
    });
    await page.goto('/?mode=wallpaper');
    await page.locator('#wallpaperTargetDevice').selectOption('iphone-17');
    await page.locator('#downloadBtn').click();
    await page.getByRole('button', { name: 'Share', exact: true }).click();
    await expect(page.locator('#shareImageNativeBtn')).toBeVisible();
    await page.getByRole('button', { name: 'Share image from this device' }).click();
    await expect(page.locator('#shareFeedback')).toHaveText('The exported image was shared from your device.');

    const sharedDesign = await page.evaluate(() => window.__sharedDesign);
    expect(sharedDesign.title).toBe('A design I made with TextBI');
    expect(sharedDesign.fileName).toMatch(/^textbi-wallpaper-/);
    expect(sharedDesign.fileType).toBe('image/png');
    expect(sharedDesign.fileSize).toBeGreaterThan(0);
    expect(sharedDesign.text).toContain('Check out this design I made with TextBI! What do you think?');
    expect(sharedDesign.text).toContain('https://anasjdev.github.io/TEXTBI/?mode=wallpaper');
});

test('wallpaper dimensions are device-based and banner dimensions stay fixed', async ({ page }) => {
    await page.goto('/?mode=wallpaper');
    const wallpaperLabel = await page.evaluate(() => {
        const ratio = Math.max(1, Number(window.devicePixelRatio) || 1);
        let width = Math.round(window.screen.width * ratio);
        let height = Math.round(window.screen.height * ratio);
        const longestEdge = Math.max(width, height);
        if (longestEdge > 8192) {
            const scale = 8192 / longestEdge;
            width = Math.round(width * scale);
            height = Math.round(height * scale);
        }
        return `${width.toLocaleString()} × ${height.toLocaleString()} px · Device`;
    });
    await expect(page.locator('#canvasDimensions')).toHaveText(wallpaperLabel);

    await page.locator('#wallpaperTargetDevice').selectOption('iphone-17');
    await expect(page.locator('#canvasDimensions')).toHaveText('1,206 × 2,622 px · iPhone 17 · portrait');
    await expect(page.locator('#wallpaperDimensionHint')).toContainText('share 1,206 × 2,622 px');
    await page.locator('#wallpaperTargetDevice').selectOption('iphone-18-pro-max');
    await expect(page.locator('#canvasDimensions')).toHaveText('1,320 × 2,868 px · iPhone 18 Pro Max · portrait');
    await expect(page.locator('#wallpaperDimensionHint')).toContainText('6.9-inch iPhone 18 Pro Max');
    await page.locator('#downloadBtn').click();
    await expect(page.locator('#exportDescription')).toContainText('PNG · 1,320 × 2,868 px');
    await expect(page.locator('#exportPreviewNote')).toContainText('6.9-inch iPhone 18 Pro Max');
    const proMaxPreview = await page.locator('#wallpaperDevicePreview').boundingBox();
    expect(proMaxPreview.width).toBeGreaterThan(260);
    const exportedDimensions = await page.locator('#wallpaperMockupImage').evaluate(async (image) => {
        const bitmap = await createImageBitmap(await fetch(image.src).then((response) => response.blob()));
        return { width: bitmap.width, height: bitmap.height };
    });
    expect(exportedDimensions).toEqual({ width: 1320, height: 2868 });
    await page.locator('#cancelExportBtn').click();

    await page.getByRole('tab', { name: 'YouTube Banner' }).click();
    await expect(page.locator('#canvasDimensions')).toHaveText('2560 × 1440 px');
});

test('uploaded image framing and image-filled wallpaper export preserve full-size output', async ({ page }) => {
    await page.goto('/?mode=wallpaper');
    await page.locator('#wallpaperTargetDevice').selectOption('iphone-17');
    await page.locator('#imageUpload').setInputFiles(path.join(__dirname, '..', 'assets', 'examples', 'textbi-logo-nova.png'));
    await expect(page.locator('#editorStatus')).toContainText('Background image ready.');
    await expect.poll(() => page.locator('#uploadedImage').evaluate((image) => image.naturalWidth)).toBeGreaterThan(0);

    await page.locator('#imagePositionX').evaluate((input) => {
        input.value = '65';
        input.dispatchEvent(new Event('input', { bubbles: true }));
    });
    await page.locator('#imageZoom').evaluate((input) => {
        input.value = '1.5';
        input.dispatchEvent(new Event('input', { bubbles: true }));
    });
    await expect(page.locator('#imagePositionXValue')).toHaveText('65%');
    await expect(page.locator('#imageZoomValue')).toHaveText('1.5×');
    await expect(page.locator('#uploadedImage')).toHaveAttribute('src', /^blob:/);

    await page.locator('#wallpaperImageTextMask').check();
    await expect(page.locator('#wallpaperMaskBackgroundControls')).toBeVisible();
    await page.locator('#wallpaperMaskBackgroundMode').selectOption('gradient');
    await expect(page.locator('#wallpaperMaskGradientColorControl')).toBeVisible();
    await page.locator('#downloadBtn').click();
    await expect(page.locator('#exportDescription')).toContainText('PNG · 1,206 × 2,622 px');
    await expect(page.locator('#wallpaperImageTextMask')).toBeChecked();

    const exportedImage = await page.locator('#wallpaperMockupImage').evaluate(async (image) => {
        const bitmap = await createImageBitmap(await fetch(image.src).then((response) => response.blob()));
        return { width: bitmap.width, height: bitmap.height, src: image.src };
    });
    expect(exportedImage).toMatchObject({ width: 1206, height: 2622 });
    expect(exportedImage.src).toBe(await page.locator('#exportPreview').getAttribute('src'));
    await page.locator('#wallpaperPreviewFrame').selectOption('image');
    await expect(page.locator('#exportPreview')).toBeVisible();
    const exactPreviewSize = await page.locator('#exportPreview').evaluate(async (image) => {
        const bitmap = await createImageBitmap(await fetch(image.src).then((response) => response.blob()));
        return { width: bitmap.width, height: bitmap.height };
    });
    expect(exactPreviewSize).toEqual({ width: 1206, height: 2622 });
});

test('portrait wallpaper canvas fits the preview height without changing its aspect ratio', async ({ page }) => {
    for (const viewport of [{ width: 1280, height: 900 }, { width: 390, height: 844 }]) {
        await page.setViewportSize(viewport);
        await page.goto('/?mode=wallpaper');
        await page.locator('#textSize').evaluate((slider) => {
            slider.value = slider.max;
            slider.dispatchEvent(new Event('input', { bubbles: true }));
        });
        await page.locator('#wallpaperTargetDevice').selectOption('iphone-17');
        const fit = await page.evaluate(() => {
            const canvas = document.querySelector('#screenshotContainer').getBoundingClientRect();
            const title = document.querySelector('#textBehind');
            const range = document.createRange();
            range.selectNodeContents(title);
            const titleBounds = range.getBoundingClientRect();
            return {
                width: canvas.width,
                height: canvas.height,
                aspectRatio: canvas.width / canvas.height,
                viewportAspectRatio: 1206 / 2622,
                heightLimit: Math.min(window.innerHeight * 0.68, 640),
                titleFits: titleBounds.left >= canvas.left && titleBounds.right <= canvas.right,
                titleFontSize: Number.parseFloat(getComputedStyle(title).fontSize),
                pageWidth: document.documentElement.scrollWidth,
                viewportWidth: document.documentElement.clientWidth
            };
        });
        expect(fit.width).toBeGreaterThan(0);
        expect(Math.abs(fit.aspectRatio - fit.viewportAspectRatio)).toBeLessThan(0.01);
        expect(fit.height).toBeLessThanOrEqual(fit.heightLimit + 1);
        expect(fit.titleFits).toBe(true);
        expect(fit.titleFontSize).toBeLessThan(200);
        expect(fit.pageWidth).toBeLessThanOrEqual(fit.viewportWidth);
    }
});

test('YouTube safe-area guide scales from official dimensions on desktop and tablet previews', async ({ page }) => {
    for (const viewport of [{ width: 1280, height: 900 }, { width: 820, height: 1180 }]) {
        await page.setViewportSize(viewport);
        await page.goto('/?mode=banner');
        const guide = await page.evaluate(() => {
            const canvas = document.querySelector('#screenshotContainer').getBoundingClientRect();
            const area = document.querySelector('#safeAreaGuide').getBoundingClientRect();
            return {
                width: area.width / canvas.width * 2560,
                height: area.height / canvas.height * 1440,
                left: (area.left - canvas.left) / canvas.width * 2560,
                top: (area.top - canvas.top) / canvas.height * 1440
            };
        });
        expect(Math.abs(guide.width - 1543.75)).toBeLessThan(1);
        expect(Math.abs(guide.height - 422.5)).toBeLessThan(1);
        expect(Math.abs(guide.left - 508.125)).toBeLessThan(1);
        expect(Math.abs(guide.top - 508.75)).toBeLessThan(1);
        await expect(page.locator('#canvasDimensions')).toHaveText('2560 × 1440 px');
    }
});

test('YouTube safe-area checkbox hides, restores, and persists the guide', async ({ page }) => {
    await page.goto('/?mode=banner');
    const toggle = page.getByRole('checkbox', { name: 'Show YouTube safe-area guide' });
    const guide = page.locator('#safeAreaGuide');
    await expect(toggle).toBeChecked();
    await expect(guide).toBeVisible();

    await toggle.uncheck();
    await expect(guide).toBeHidden();
    await page.getByRole('tab', { name: 'Logo' }).click();
    await expect(guide).toBeHidden();
    await page.getByRole('tab', { name: 'YouTube Banner' }).click();
    await expect(guide).toBeHidden();

    await page.waitForTimeout(1000);
    await page.reload();
    await expect(toggle).not.toBeChecked();
    await expect(guide).toBeHidden();

    await toggle.check();
    await expect(guide).toBeVisible();
});

test('wallpaper destination persists, loads old projects safely, and labels exports', async ({ page }) => {
    await page.goto('/?mode=wallpaper');
    const initialDimensions = await page.locator('#canvasDimensions').textContent();
    await expect(page.locator('#wallpaperUse')).toBeHidden();
    await page.locator('#downloadBtn').click();
    await expect(page.locator('#wallpaperUse')).toBeVisible();
    await page.locator('#wallpaperPreviewFrame').selectOption('phone');
    await page.locator('#wallpaperUse').selectOption('lock-screen');
    await expect(page.locator('#canvasDimensions')).toHaveText(initialDimensions);
    await expect(page.locator('#wallpaperLockPreview')).toBeVisible();
    await expect(page.locator('#wallpaperHomePreview')).toBeHidden();
    await page.locator('#cancelExportBtn').click();
    await expect(page.locator('#undoBtn')).toBeEnabled();
    await page.locator('#undoBtn').click();
    await expect(page.locator('#wallpaperUse')).toHaveValue('home-screen');

    await page.locator('#downloadBtn').click();
    await page.locator('#wallpaperUse').selectOption('lock-screen');
    await page.locator('#cancelExportBtn').click();
    const [projectDownload] = await Promise.all([
        page.waitForEvent('download'),
        page.getByRole('button', { name: 'Save project as JSON' }).click()
    ]);
    const project = JSON.parse(fs.readFileSync(await projectDownload.path(), 'utf8'));
    expect(project.state.wallpaperUse).toBe('lock-screen');

    delete project.state.wallpaperUse;
    delete project.state.wallpaperTargetDevice;
    delete project.state.wallpaperOrientation;
    delete project.state.wallpaperCustomWidth;
    delete project.state.wallpaperCustomHeight;
    await page.locator('#projectFileInput').setInputFiles({
        name: 'legacy-textbi-project.json',
        mimeType: 'application/json',
        buffer: Buffer.from(JSON.stringify(project))
    });
    await expect(page.locator('#wallpaperUse')).toHaveValue('home-screen');

    await page.locator('#downloadBtn').click();
    await page.locator('#wallpaperUse').selectOption('lock-screen');
    await page.locator('#cancelExportBtn').click();
    await page.waitForTimeout(1100);
    await page.reload();
    await expect(page.locator('#wallpaperUse')).toHaveValue('lock-screen');
    await page.locator('#downloadBtn').click();
    await expect(page.locator('#finalDownloadBtn')).toBeEnabled();
    await page.locator('#wallpaperPreviewFrame').selectOption('phone');
    await expect(page.locator('#wallpaperLockPreview')).toBeVisible();
    const [imageDownload] = await Promise.all([
        page.waitForEvent('download'),
        page.locator('#finalDownloadBtn').click()
    ]);
    expect(imageDownload.suggestedFilename()).toContain('lock-screen');
});

test('wallpaper device and custom sizes export exact pixels and show preview-only frames', async ({ page }) => {
    const runtimeErrors = [];
    const imagePixelDigest = async (selector) => page.locator(selector).evaluate(async (image) => {
        const bitmap = await createImageBitmap(await fetch(image.src).then((response) => response.blob()));
        const canvas = document.createElement('canvas');
        canvas.width = bitmap.width;
        canvas.height = bitmap.height;
        const context = canvas.getContext('2d');
        context.drawImage(bitmap, 0, 0);
        const pixels = context.getImageData(0, 0, bitmap.width, bitmap.height).data;
        const digest = await crypto.subtle.digest('SHA-256', pixels);
        return {
            width: bitmap.width,
            height: bitmap.height,
            digest: Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('')
        };
    });
    page.on('pageerror', (error) => runtimeErrors.push(error.message));
    await page.goto('/?mode=wallpaper');
    await page.locator('#wallpaperTargetDevice').selectOption('iphone-17');
    await expect(page.locator('#canvasDimensions')).toHaveText('1,206 × 2,622 px · iPhone 17 · portrait');
    await page.locator('#wallpaperOrientation').selectOption('landscape');
    await expect(page.locator('#canvasDimensions')).toHaveText('2,622 × 1,206 px · iPhone 17 · landscape');
    const [deviceProjectDownload] = await Promise.all([
        page.waitForEvent('download'),
        page.getByRole('button', { name: 'Save project as JSON' }).click()
    ]);
    const deviceProject = JSON.parse(fs.readFileSync(await deviceProjectDownload.path(), 'utf8'));
    expect(deviceProject.state).toMatchObject({
        wallpaperTargetDevice: 'iphone-17',
        wallpaperOrientation: 'landscape',
        wallpaperWidth: 2622,
        wallpaperHeight: 1206
    });
    await page.locator('#projectFileInput').setInputFiles({
        name: 'device-wallpaper-project.json',
        mimeType: 'application/json',
        buffer: Buffer.from(JSON.stringify(deviceProject))
    });
    await expect(page.locator('#wallpaperTargetDevice')).toHaveValue('iphone-17');
    await expect(page.locator('#wallpaperOrientation')).toHaveValue('landscape');
    await expect(page.locator('#canvasDimensions')).toHaveText('2,622 × 1,206 px · iPhone 17 · landscape');

    await page.locator('#downloadBtn').click();
    await expect(page.locator('#exportDescription')).toContainText('PNG · 2,622 × 1,206 px');
    await expect(page.locator('#wallpaperMockupPanel')).toBeVisible();
    await expect(page.locator('#wallpaperDevicePreview')).toHaveAttribute('data-frame', 'phone');
    await expect(page.locator('#rotateDevicePreviewBtn')).toBeVisible();
    await expect(page.locator('#wallpaperDevicePreview')).toHaveAttribute('data-orientation', 'landscape');
    const imageBeforeDeviceRotation = await imagePixelDigest('#wallpaperMockupImage');
    await page.getByRole('button', { name: 'Rotate device preview to portrait' }).click();
    await expect(page.locator('#wallpaperDevicePreview')).toHaveAttribute('data-orientation', 'portrait');
    const portraitDeviceBounds = await page.locator('#wallpaperDevicePreview').boundingBox();
    expect(portraitDeviceBounds.height).toBeGreaterThan(portraitDeviceBounds.width);
    const phoneDockSpacing = await page.evaluate(() => {
        const search = document.querySelector('.wallpaper-home-search').getBoundingClientRect();
        const dock = document.querySelector('.wallpaper-home-dock').getBoundingClientRect();
        return dock.top - search.bottom;
    });
    expect(phoneDockSpacing).toBeGreaterThan(0);
    expect(await page.locator('.wallpaper-home-dock').evaluate((dock) =>
        getComputedStyle(dock).backdropFilter
    )).toBe('blur(24px)');
    expect(await page.locator('.wallpaper-home-dock').evaluate((dock) =>
        getComputedStyle(dock).borderRadius
    )).toBe('24px');
    expect(await imagePixelDigest('#wallpaperMockupImage')).toEqual(imageBeforeDeviceRotation);
    await page.getByRole('button', { name: 'Rotate device preview to landscape' }).click();
    const landscapeDeviceBounds = await page.locator('#wallpaperDevicePreview').boundingBox();
    expect(landscapeDeviceBounds.width).toBeGreaterThan(landscapeDeviceBounds.height);
    await expect(page.locator('#wallpaperHomePreview')).toBeVisible();
    await expect(page.locator('.wallpaper-home-search')).toBeHidden();
    await expect(page.locator('#wallpaperPhoneHomeUi .wallpaper-ios-photos')).toBeVisible();
    await expect(page.locator('#wallpaperCalendarDay')).toHaveText(String(new Date().getDate()));
    const landscapeHomeLayout = await page.evaluate(() => {
        const screen = document.querySelector('.wallpaper-device-screen').getBoundingClientRect();
        const dock = document.querySelector('.wallpaper-home-dock').getBoundingClientRect();
        const gridApps = Array.from(document.querySelectorAll('#wallpaperPhoneHomeUi .wallpaper-home-grid .wallpaper-home-app'));
        const lastGridAppBottom = Math.max(...gridApps.map((app) => app.getBoundingClientRect().bottom));
        const appNames = Array.from(document.querySelectorAll('#wallpaperPhoneHomeUi .wallpaper-home-app'))
            .map((app) => app.dataset.app);
        const dockIconWidths = Array.from(document.querySelectorAll('#wallpaperPhoneHomeUi .wallpaper-home-dock .wallpaper-home-app-icon'))
            .map((icon) => icon.getBoundingClientRect().width);
        return {
            appDockGap: dock.top - lastGridAppBottom,
            dockWidthRatio: dock.width / screen.width,
            appNames,
            dockIconWidths
        };
    });
    expect(landscapeHomeLayout.appDockGap).toBeGreaterThanOrEqual(0);
    expect(landscapeHomeLayout.dockWidthRatio).toBeLessThan(0.75);
    expect(new Set(landscapeHomeLayout.appNames).size).toBe(landscapeHomeLayout.appNames.length);
    expect(Math.max(...landscapeHomeLayout.dockIconWidths)).toBeLessThanOrEqual(28);
    const wallpaperPreviewTime = await page.evaluate(() =>
        new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit' }).format(new Date())
    );
    await expect(page.locator('#wallpaperHomeStatusTime')).toHaveText(wallpaperPreviewTime);
    await expect(page.locator('#wallpaperPhoneHomeUi .wallpaper-home-app')).toHaveCount(12);
    await expect(page.locator('#exportPreviewNote')).toContainText('preview-only');
    await page.locator('#wallpaperPreviewFrame').selectOption('tablet');
    await expect(page.locator('#wallpaperDevicePreview')).toHaveAttribute('data-frame', 'tablet');
    await expect(page.locator('#rotateDevicePreviewBtn')).toBeVisible();
    await expect(page.locator('#wallpaperHomePreview > .wallpaper-preview-dynamic-island')).toBeHidden();
    await expect(page.locator('#wallpaperHomePhoneStatus')).toBeHidden();
    await expect(page.locator('#wallpaperHomeTabletStatus')).toBeVisible();
    await expect(page.locator('#wallpaperTabletStatusTime')).toHaveText(wallpaperPreviewTime);
    await expect(page.locator('#wallpaperTabletHomeUi')).toBeVisible();
    await expect(page.locator('#wallpaperPhoneHomeUi')).toBeHidden();
    await expect(page.locator('.wallpaper-ipad-app-row .wallpaper-home-app')).toHaveCount(5);
    await expect(page.locator('.wallpaper-ipad-dock .wallpaper-home-app')).toHaveCount(8);
    await expect(page.locator('.wallpaper-ipad-page-indicators')).toBeVisible();
    const tabletStatusDate = await page.evaluate(() => {
        const parts = new Intl.DateTimeFormat('en-US', {
            weekday: 'short',
            month: 'short',
            day: 'numeric'
        }).formatToParts(new Date()).reduce((result, part) => {
            result[part.type] = part.value;
            return result;
        }, {});
        return `${parts.weekday} ${parts.month} ${parts.day}`;
    });
    await expect(page.locator('#wallpaperTabletStatusDate')).toHaveText(tabletStatusDate);
    await expect(page.locator('#wallpaperMockupImage')).toHaveAttribute('src', await page.locator('#exportPreview').getAttribute('src'));
    const tabletIconWidth = await page.locator('.wallpaper-ipad-app-row .wallpaper-home-app-icon')
        .first().evaluate((icon) => icon.getBoundingClientRect().width);
    expect(tabletIconWidth).toBeGreaterThanOrEqual(30);
    await page.getByRole('button', { name: 'Rotate device preview to portrait' }).click();
    const portraitTabletBounds = await page.locator('#wallpaperDevicePreview').boundingBox();
    expect(portraitTabletBounds.height).toBeGreaterThan(portraitTabletBounds.width);
    const tabletDockSpacing = await page.evaluate(() => {
        const indicators = document.querySelector('.wallpaper-ipad-page-indicators').getBoundingClientRect();
        const dock = document.querySelector('.wallpaper-ipad-dock').getBoundingClientRect();
        return dock.top - indicators.bottom;
    });
    expect(tabletDockSpacing).toBeGreaterThan(0);
    await page.getByRole('button', { name: 'Rotate device preview to landscape' }).click();
    await page.locator('#wallpaperPreviewFrame').selectOption('desktop');
    await expect(page.locator('#wallpaperDesktopPreview')).toBeVisible();
    await expect(page.locator('#rotateDevicePreviewBtn')).toBeHidden();
    const desktopPreviewTime = await page.evaluate(() => {
        const parts = new Intl.DateTimeFormat('en-US', {
            weekday: 'short',
            month: 'short',
            day: 'numeric',
            hour: 'numeric',
            minute: '2-digit'
        }).formatToParts(new Date()).reduce((result, part) => {
            result[part.type] = part.value;
            return result;
        }, {});
        return `${parts.weekday} ${parts.month} ${parts.day}  ${parts.hour}:${parts.minute} ${parts.dayPeriod}`;
    });
    await expect(page.locator('#wallpaperDesktopClock')).toHaveText(desktopPreviewTime);
    await expect(page.locator('#wallpaperHomePreview')).toBeHidden();
    await expect(page.locator('.wallpaper-desktop-icon')).toHaveCount(3);
    await expect(page.locator('.wallpaper-desktop-icon')).toContainText(['Macintosh HD', 'Projects', 'Wallpaper.png']);
    await expect(page.locator('.wallpaper-desktop-app')).toHaveCount(7);
    expect(await page.locator('.wallpaper-desktop-app').evaluateAll((apps) =>
        apps.map((app) => app.dataset.app)
    )).toEqual(['finder', 'safari', 'messages', 'mail', 'photos', 'music', 'settings']);
    await expect(page.locator('.wallpaper-desktop-dock')).toBeVisible();
    await expect(page.locator('.wallpaper-desktop-menubar-left .fa-apple')).toBeVisible();
    await expect(page.locator('.wallpaper-desktop-menubar-status > i')).toHaveCount(4);
    await expect(page.locator('.wallpaper-desktop-dock-separator')).toBeVisible();
    await expect(page.locator('.wallpaper-desktop-trash')).toBeVisible();
    await expect(page.locator('#wallpaperMockupImage')).toHaveAttribute('src', await page.locator('#exportPreview').getAttribute('src'));
    await expect(page.locator('#wallpaperDesktopFileThumbnail')).toHaveAttribute('src', await page.locator('#exportPreview').getAttribute('src'));
    expect(await page.locator('.wallpaper-desktop-menubar').evaluate((node) =>
        getComputedStyle(node).backdropFilter
    )).toBe('blur(20px)');
    expect((await page.locator('.wallpaper-desktop-menubar').boundingBox()).height).toBe(22);
    const desktopLayout = await page.evaluate(() => {
        const screen = document.querySelector('.wallpaper-device-screen').getBoundingClientRect();
        const icons = document.querySelector('.wallpaper-desktop-icons').getBoundingClientRect();
        const dock = document.querySelector('.wallpaper-desktop-dock').getBoundingClientRect();
        const bezel = document.querySelector('#wallpaperDevicePreview');
        return {
            iconsOnRight: icons.left > screen.left + screen.width / 2,
            dockCentered: Math.abs(dock.left + dock.width / 2 - (screen.left + screen.width / 2)) < 2,
            bezelRadius: getComputedStyle(bezel).borderRadius,
            wallpaperFit: getComputedStyle(document.querySelector('#wallpaperMockupImage')).objectFit,
            dockIconWidth: document.querySelector('.wallpaper-desktop-app-icon').getBoundingClientRect().width
        };
    });
    expect(desktopLayout).toMatchObject({
        iconsOnRight: true,
        dockCentered: true,
        bezelRadius: '20px',
        wallpaperFit: 'cover'
    });
    expect(desktopLayout.dockIconWidth).toBeGreaterThanOrEqual(26);
    expect(desktopLayout.dockIconWidth).toBeLessThanOrEqual(30);
    expect(await page.locator('.wallpaper-desktop-dock').evaluate((dock) =>
        getComputedStyle(dock).borderRadius
    )).toBe('14px');
    const desktopWallpaperImage = await imagePixelDigest('#wallpaperMockupImage');
    await page.locator('#wallpaperUse').selectOption('lock-screen');
    await expect(page.locator('#wallpaperDesktopPreview')).toBeHidden();
    await expect(page.locator('#wallpaperDesktopLockPreview')).toBeVisible();
    await expect(page.locator('#wallpaperDesktopLockClock')).toBeVisible();
    await expect(page.locator('.wallpaper-desktop-user-name')).toBeVisible();
    expect(await imagePixelDigest('#wallpaperMockupImage')).toEqual(desktopWallpaperImage);
    await expect(page.locator('#exportPreviewNote')).toContainText('Illustrative macOS login screen');
    const macLockClock = await page.evaluate(() => ({
        date: new Intl.DateTimeFormat(undefined, { weekday: 'long', month: 'long', day: 'numeric' }).format(new Date()),
        time: new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit' }).format(new Date())
    }));
    await expect(page.locator('#wallpaperDesktopLockDate')).toHaveText(macLockClock.date);
    await expect(page.locator('#wallpaperDesktopLockClock')).toHaveText(macLockClock.time);
    await page.locator('#wallpaperUse').selectOption('home-screen');
    await expect(page.locator('#wallpaperDesktopPreview')).toBeVisible();
    await page.locator('#wallpaperPreviewFrame').selectOption('image');
    await expect(page.locator('#rotateDevicePreviewBtn')).toBeHidden();
    await expect(page.locator('#wallpaperDesktopPreview')).toBeHidden();
    await expect(page.locator('#wallpaperMockupPanel')).toBeHidden();
    await expect(page.locator('#exportPreview')).toBeVisible();
    const deviceExport = await imagePixelDigest('#exportPreview');
    expect(deviceExport).toMatchObject({ width: 2622, height: 1206 });

    await page.locator('#wallpaperPreviewFrame').selectOption('auto');
    await page.locator('#wallpaperUse').selectOption('lock-screen');
    await expect(page.locator('#exportOverlay')).toHaveClass(/active/);
    await expect(page.locator('#wallpaperLockPreview')).toBeVisible();
    await expect(page.locator('#wallpaperHomePreview')).toBeHidden();
    const lockPreview = await page.evaluate(() => ({
        time: new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit' }).format(new Date()),
        date: new Intl.DateTimeFormat(undefined, { weekday: 'long', month: 'long', day: 'numeric' }).format(new Date())
    }));
    await expect(page.locator('#wallpaperLockClock')).toHaveText(lockPreview.time);
    await expect(page.locator('#wallpaperLockDate')).toHaveText(lockPreview.date);
    const lockScreenExport = await imagePixelDigest('#wallpaperMockupImage');
    expect(lockScreenExport).toEqual(deviceExport);
    await page.locator('#cancelExportBtn').click();

    await page.locator('#wallpaperTargetDevice').selectOption('custom');
    await page.locator('#wallpaperCustomWidth').fill('800');
    await page.locator('#wallpaperCustomHeight').fill('1280');
    await page.locator('#wallpaperCustomHeight').press('Tab');
    await expect(page.locator('#canvasDimensions')).toHaveText('800 × 1,280 px · Custom');

    const [projectDownload] = await Promise.all([
        page.waitForEvent('download'),
        page.getByRole('button', { name: 'Save project as JSON' }).click()
    ]);
    const project = JSON.parse(fs.readFileSync(await projectDownload.path(), 'utf8'));
    expect(project.state).toMatchObject({
        wallpaperTargetDevice: 'custom',
        wallpaperCustomWidth: '800',
        wallpaperCustomHeight: '1280',
        wallpaperWidth: 800,
        wallpaperHeight: 1280
    });

    await page.locator('#downloadBtn').click();
    await expect(page.locator('#exportDescription')).toContainText('PNG · 800 × 1,280 px');
    await page.locator('#wallpaperPreviewFrame').selectOption('image');
    const customExport = await page.locator('#exportPreview').evaluate(async (image) => {
        const bitmap = await createImageBitmap(await fetch(image.src).then((response) => response.blob()));
        return { width: bitmap.width, height: bitmap.height };
    });
    expect(customExport).toEqual({ width: 800, height: 1280 });
    expect(runtimeErrors).toEqual([]);
});

test('logo and YouTube export mockups switch layout without changing the artwork', async ({ page }) => {
    const runtimeErrors = [];
    page.on('pageerror', (error) => runtimeErrors.push(error.message));
    await page.goto('/?mode=logo');
    await page.locator('#downloadBtn').click();
    await expect(page.locator('#logoMockupPanel')).toBeVisible();
    await expect(page.locator('#exportPreview')).toBeHidden();
    await expect(page.locator('#logoPreviewFrame')).toHaveAttribute('data-shape', 'square');
    await page.locator('#logoPreviewShape').selectOption('circle');
    await expect(page.locator('#logoPreviewFrame')).toHaveAttribute('data-shape', 'circle');
    await expect(page.locator('#logoCircleOutline')).toBeVisible();
    await expect(page.locator('#logoSquareOutline')).toBeHidden();
    const logoExport = await page.locator('#logoMockupImage').evaluate(async (image) => {
        const bitmap = await createImageBitmap(await fetch(image.src).then((response) => response.blob()));
        return { width: bitmap.width, height: bitmap.height };
    });
    expect(logoExport).toEqual({ width: 1024, height: 1024 });
    await page.locator('#logoPreviewShape').selectOption('image');
    await expect(page.locator('#logoMockupPanel')).toBeHidden();
    await expect(page.locator('#exportPreview')).toBeVisible();
    await expect(page.locator('#exportPreviewNote')).toContainText('exact 1,024 × 1,024 px exported logo');
    const exactLogoPreview = await page.locator('#exportPreview').evaluate(async (image) => {
        const blob = await fetch(image.src).then((response) => response.blob());
        const bitmap = await createImageBitmap(blob);
        return { width: bitmap.width, height: bitmap.height, type: blob.type, src: image.src };
    });
    expect(exactLogoPreview).toMatchObject({ width: 1024, height: 1024, type: 'image/png' });
    expect(exactLogoPreview.src).toBe(await page.locator('#logoMockupImage').getAttribute('src'));

    await page.locator('#cancelExportBtn').click();
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/?mode=banner');
    await page.locator('#downloadBtn').click();
    await expect(page.locator('#youtubeMockupPanel')).toBeVisible();
    await expect(page.locator('.youtube-mockup-avatar')).toHaveText('?');
    const getVisibleBannerCrop = () => page.locator('#youtubeMockupImage').evaluate((image) => {
        const banner = image.parentElement.getBoundingClientRect();
        const imageBounds = image.getBoundingClientRect();
        const scaleX = imageBounds.width / 2560;
        const scaleY = imageBounds.height / 1440;
        return {
            width: banner.width / scaleX,
            height: banner.height / scaleY,
            left: (banner.left - imageBounds.left) / scaleX,
            top: (banner.top - imageBounds.top) / scaleY
        };
    });
    const expectCropValue = (actual, expected) => expect(Math.abs(actual - expected)).toBeLessThan(1);
    await page.locator('#youtubePreviewSurface').selectOption('mobile');
    await expect(page.locator('#youtubeMockup')).toHaveAttribute('data-surface', 'mobile');
    const mobileBannerRatio = await page.locator('.youtube-mockup-banner').evaluate((banner) =>
        banner.getBoundingClientRect().width / banner.getBoundingClientRect().height
    );
    expect(mobileBannerRatio).toBeCloseTo(1543.75 / 422.5, 2);
    const mobileCrop = await getVisibleBannerCrop();
    expectCropValue(mobileCrop.width, 1543.75);
    expectCropValue(mobileCrop.height, 422.5);
    expectCropValue(mobileCrop.left, 508.125);
    expectCropValue(mobileCrop.top, 508.75);
    await expect(page.locator('#exportPreviewNote')).toContainText('1,543.75 × 422.5 px');
    const mobilePreviewBounds = await page.evaluate(() => {
        const popup = document.querySelector('.export-popup').getBoundingClientRect();
        const stage = document.querySelector('#exportPreviewStage').getBoundingClientRect();
        const channel = document.querySelector('#youtubeMockup').getBoundingClientRect();
        return {
            viewportWidth: document.documentElement.clientWidth,
            pageWidth: document.documentElement.scrollWidth,
            popupLeft: popup.left,
            popupRight: popup.right,
            stageLeft: stage.left,
            stageRight: stage.right,
            channelLeft: channel.left,
            channelRight: channel.right
        };
    });
    expect(mobilePreviewBounds.pageWidth).toBeLessThanOrEqual(mobilePreviewBounds.viewportWidth);
    expect(mobilePreviewBounds.popupLeft).toBeGreaterThanOrEqual(0);
    expect(mobilePreviewBounds.popupRight).toBeLessThanOrEqual(mobilePreviewBounds.viewportWidth);
    expect(mobilePreviewBounds.channelLeft).toBeGreaterThanOrEqual(mobilePreviewBounds.stageLeft);
    expect(mobilePreviewBounds.channelRight).toBeLessThanOrEqual(mobilePreviewBounds.stageRight);
    await page.locator('#youtubePreviewSurface').selectOption('tablet');
    await expect(page.locator('#youtubeMockup')).toHaveAttribute('data-surface', 'tablet');
    const tabletBannerRatio = await page.locator('.youtube-mockup-banner').evaluate((banner) =>
        banner.getBoundingClientRect().width / banner.getBoundingClientRect().height
    );
    expect(tabletBannerRatio).toBeCloseTo(1855 / 422.5, 2);
    const tabletCrop = await getVisibleBannerCrop();
    expectCropValue(tabletCrop.width, 1855);
    expectCropValue(tabletCrop.height, 422.5);
    expectCropValue(tabletCrop.left, 352.5);
    await page.locator('#youtubePreviewSurface').selectOption('desktop');
    const desktopBannerRatio = await page.locator('.youtube-mockup-banner').evaluate((banner) =>
        banner.getBoundingClientRect().width / banner.getBoundingClientRect().height
    );
    expect(desktopBannerRatio).toBeCloseTo(2560 / 422.5, 2);
    const desktopCrop = await getVisibleBannerCrop();
    expectCropValue(desktopCrop.width, 2560);
    expectCropValue(desktopCrop.height, 422.5);
    expectCropValue(desktopCrop.left, 0);
    expectCropValue(desktopCrop.top, 508.75);
    await page.locator('#youtubePreviewSurface').selectOption('tv');
    await expect(page.locator('#youtubeMockup')).toHaveAttribute('data-surface', 'tv');
    const tvBannerRatio = await page.locator('.youtube-mockup-banner').evaluate((banner) =>
        banner.getBoundingClientRect().width / banner.getBoundingClientRect().height
    );
    expect(tvBannerRatio).toBeCloseTo(16 / 9, 1);
    const tvCrop = await getVisibleBannerCrop();
    expectCropValue(tvCrop.width, 2560);
    expectCropValue(tvCrop.height, 1440);
    expectCropValue(tvCrop.left, 0);
    expectCropValue(tvCrop.top, 0);
    for (const viewport of [
        { width: 320, height: 720 },
        { width: 768, height: 1024 },
        { width: 1280, height: 900 }
    ]) {
        await page.setViewportSize(viewport);
        await page.locator('#youtubePreviewSurface').selectOption('mobile');
        const resizedCrop = await getVisibleBannerCrop();
        expectCropValue(resizedCrop.width, 1543.75);
        expectCropValue(resizedCrop.height, 422.5);
        expectCropValue(resizedCrop.left, 508.125);
        expectCropValue(resizedCrop.top, 508.75);
        const responsiveWidth = await page.evaluate(() => ({
            page: document.documentElement.scrollWidth,
            viewport: window.innerWidth
        }));
        expect(responsiveWidth.page).toBeLessThanOrEqual(responsiveWidth.viewport);
    }
    const surfaceWidths = {};
    for (const surface of ['desktop', 'tablet', 'mobile', 'tv']) {
        await page.locator('#youtubePreviewSurface').selectOption(surface);
        surfaceWidths[surface] = await page.locator('#youtubeMockup').evaluate((mockup) =>
            Math.round(mockup.getBoundingClientRect().width)
        );
    }
    expect(surfaceWidths).toEqual({ desktop: 760, tablet: 680, mobile: 430, tv: 820 });
    await page.locator('#youtubePreviewLayout').selectOption('image');
    await expect(page.locator('#youtubeMockupPanel')).toBeHidden();
    await expect(page.locator('#exportPreview')).toBeVisible();
    const bannerExport = await page.locator('#exportPreview').evaluate(async (image) => {
        const bitmap = await createImageBitmap(await fetch(image.src).then((response) => response.blob()));
        return { width: bitmap.width, height: bitmap.height };
    });
    expect(bannerExport).toEqual({ width: 2560, height: 1440 });
    expect(runtimeErrors).toEqual([]);
});

test('phone and tablet export sharing and rotation controls remain usable without overflow', async ({ page }) => {
    for (const viewport of [
        { width: 320, height: 720 },
        { width: 390, height: 844 },
        { width: 768, height: 1024 }
    ]) {
        await page.setViewportSize(viewport);
        await page.goto('/?mode=wallpaper');
        await page.locator('#wallpaperTargetDevice').selectOption('iphone-17');
        const editorWidth = await page.evaluate(() => ({
            pageWidth: document.documentElement.scrollWidth,
            viewportWidth: window.innerWidth,
            workspaceWidth: document.querySelector('.workspace-grid').getBoundingClientRect().width,
            controlsWidth: document.querySelector('.controls').getBoundingClientRect().width
        }));
        expect(editorWidth.pageWidth).toBeLessThanOrEqual(editorWidth.viewportWidth);
        expect(editorWidth.workspaceWidth).toBeLessThanOrEqual(editorWidth.viewportWidth);
        expect(editorWidth.controlsWidth).toBeLessThanOrEqual(editorWidth.viewportWidth);
        await page.locator('#downloadBtn').click();
        await page.getByRole('button', { name: 'Share', exact: true }).click();

        const responsiveMetrics = await page.evaluate(() => {
            const popup = document.querySelector('.export-popup').getBoundingClientRect();
            const controls = document.querySelector('#wallpaperExportControls').getBoundingClientRect();
            const rotate = document.querySelector('#rotateDevicePreviewBtn').getBoundingClientRect();
            const caption = document.querySelector('#shareCaptionInput');
            const panel = document.querySelector('#shareLinksPanel').getBoundingClientRect();
            const icons = Array.from(document.querySelectorAll('.share-platform')).map((icon) => {
                const bounds = icon.getBoundingClientRect();
                return { width: bounds.width, height: bounds.height, right: bounds.right };
            });
            return {
                pageWidth: document.documentElement.scrollWidth,
                viewportWidth: window.innerWidth,
                viewportHeight: window.innerHeight,
                popup: { left: popup.left, right: popup.right, height: popup.height },
                controls: { right: controls.right },
                rotate: { width: rotate.width, height: rotate.height, right: rotate.right },
                captionWidth: caption.getBoundingClientRect().width,
                captionFontSize: getComputedStyle(caption).fontSize,
                panel: { left: panel.left, right: panel.right },
                icons
            };
        });
        expect(responsiveMetrics.pageWidth).toBeLessThanOrEqual(responsiveMetrics.viewportWidth);
        expect(responsiveMetrics.popup.left).toBeGreaterThanOrEqual(0);
        expect(responsiveMetrics.popup.right).toBeLessThanOrEqual(responsiveMetrics.viewportWidth);
        expect(responsiveMetrics.popup.height).toBeLessThanOrEqual(responsiveMetrics.viewportHeight);
        expect(responsiveMetrics.rotate.width).toBeGreaterThanOrEqual(44);
        expect(responsiveMetrics.rotate.height).toBeGreaterThanOrEqual(44);
        expect(responsiveMetrics.rotate.right).toBeLessThanOrEqual(responsiveMetrics.controls.right);
        expect(responsiveMetrics.captionWidth).toBeLessThanOrEqual(responsiveMetrics.panel.right - responsiveMetrics.panel.left);
        expect(responsiveMetrics.captionFontSize).toBe('16px');
        expect(responsiveMetrics.icons).toHaveLength(7);
        for (const icon of responsiveMetrics.icons) {
            expect(icon.width).toBeGreaterThanOrEqual(44);
            expect(icon.height).toBeGreaterThanOrEqual(44);
            expect(icon.right).toBeLessThanOrEqual(responsiveMetrics.panel.right);
        }

        await page.locator('#shareCaptionInput').fill('Made this on my phone. What do you think?');
        await expect(page.locator('#shareMessagePreview')).toContainText('Made this on my phone.');
        await page.getByRole('button', { name: 'Rotate device preview to landscape' }).click();
        await expect(page.locator('#wallpaperDevicePreview')).toHaveAttribute('data-orientation', 'landscape');
        expect(await page.locator('#wallpaperDevicePreview').evaluate((device) =>
            device.getBoundingClientRect().width > device.getBoundingClientRect().height
        )).toBe(true);
        const landscapeHomeLayout = await page.evaluate(() => {
            const screen = document.querySelector('.wallpaper-device-screen').getBoundingClientRect();
            const dock = document.querySelector('.wallpaper-home-dock').getBoundingClientRect();
            const gridApps = Array.from(document.querySelectorAll('#wallpaperPhoneHomeUi .wallpaper-home-grid .wallpaper-home-app'));
            const lastGridAppBottom = Math.max(...gridApps.map((app) => app.getBoundingClientRect().bottom));
            return { appDockGap: dock.top - lastGridAppBottom, dockWidthRatio: dock.width / screen.width };
        });
        expect(landscapeHomeLayout.appDockGap).toBeGreaterThanOrEqual(0);
        expect(landscapeHomeLayout.dockWidthRatio).toBeLessThan(0.75);
        await expect(page.locator('#rotateDevicePreviewBtn')).toBeVisible();
        await expect(page.locator('#shareLinksPanel')).toBeVisible();
        await page.locator('#cancelExportBtn').click();

        await page.locator('#wallpaperTargetDevice').selectOption('ipad-pro-11');
        await page.locator('#downloadBtn').click();
        await expect(page.locator('#wallpaperDevicePreview')).toHaveAttribute('data-frame', 'tablet');
        await expect(page.locator('#rotateDevicePreviewBtn')).toBeVisible();
        await page.getByRole('button', { name: 'Rotate device preview to landscape' }).click();
        const tabletBounds = await page.evaluate(() => {
            const stage = document.querySelector('#exportPreviewStage').getBoundingClientRect();
            const device = document.querySelector('#wallpaperDevicePreview').getBoundingClientRect();
            return { stageLeft: stage.left, stageRight: stage.right, deviceLeft: device.left, deviceRight: device.right };
        });
        expect(tabletBounds.deviceLeft).toBeGreaterThanOrEqual(tabletBounds.stageLeft);
        expect(tabletBounds.deviceRight).toBeLessThanOrEqual(tabletBounds.stageRight);
        await page.locator('#cancelExportBtn').click();
    }
});

test('full-size banner PNG export stays within the 15 second smoke threshold', async ({ page }) => {
    await page.goto('/?mode=banner');
    await page.locator('#backgroundMode').selectOption('solid');
    const startedAt = await page.evaluate(() => performance.now());
    await page.locator('#downloadBtn').click();
    await expect(page.locator('#exportDescription')).toContainText('PNG · 2,560 × 1,440 px');
    const elapsed = await page.evaluate((start) => Math.round(performance.now() - start), startedAt);
    console.log(`2560 × 1440 PNG preview generated in ${elapsed} ms.`);
    expect(elapsed).toBeLessThan(15000);
});

test('all published pages and local example images load', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    const knownPages = [
        '/',
        '/youtube-banner-maker/',
        '/logo-maker/',
        '/text-behind-image/',
        '/guides/',
        '/guides/youtube-banner-size/',
        '/guides/transparent-logo/',
        '/guides/text-behind-image/',
        '/guides/wallpaper-with-text/',
        '/guides/image-filled-text/',
        '/gaming-youtube-banner-maker/',
        '/iphone-wallpaper-maker/',
        '/showcase/'
    ];
    const robots = await page.request.get('/robots.txt');
    expect(robots.ok()).toBeTruthy();
    const robotsText = await robots.text();
    expect(robotsText).toContain('Allow: /');
    expect(robotsText).toContain('Sitemap: https://anasjdev.github.io/TEXTBI/sitemap.xml');

    const sitemapResponse = await page.request.get('/sitemap.xml');
    expect(sitemapResponse.ok()).toBeTruthy();
    const sitemap = await sitemapResponse.text();
    const sitemapPages = Array.from(sitemap.matchAll(/<loc>([^<]+)<\/loc>/g), ([, location]) => {
        const pathname = new URL(location).pathname.replace(/^\/TEXTBI/, '') || '/';
        return pathname;
    }).filter((pathname) => pathname !== '/llms.txt');
    const sitemapImages = Array.from(sitemap.matchAll(/<image:loc>([^<]+)<\/image:loc>/g), ([, location]) => location);
    expect(sitemapPages).toEqual(expect.arrayContaining(knownPages));
    for (const imageUrl of sitemapImages) {
        expect((await page.request.get(new URL(imageUrl).pathname.replace(/^\/TEXTBI/, ''))).ok()).toBeTruthy();
    }
    expect((await page.request.get('/llms.txt')).ok()).toBeTruthy();

    for (const route of new Set([...knownPages, ...sitemapPages])) {
        const response = await page.goto(route);
        expect(response && response.ok(), `${route} should load`).toBeTruthy();
        await expect(page.locator('h1')).toHaveCount(1);
        await expect(page.locator('h1')).toBeVisible();
        await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
            'href',
            `https://anasjdev.github.io/TEXTBI${route === '/' ? '/' : route}`
        );
        await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', /.+/);
        const mobileLayout = await page.evaluate(() => ({
            viewportWidth: document.documentElement.clientWidth,
            pageWidth: document.documentElement.scrollWidth
        }));
        expect(mobileLayout.pageWidth, `${route} should not overflow on mobile`).toBeLessThanOrEqual(mobileLayout.viewportWidth);
        const openGraphTitleCount = await page.locator('meta[property="og:title"]').count();
        const openGraphDescriptionCount = await page.locator('meta[property="og:description"]').count();
        expect(openGraphTitleCount).toBeLessThanOrEqual(1);
        expect(openGraphDescriptionCount).toBeLessThanOrEqual(1);
        if (route === '/') {
            expect(openGraphTitleCount).toBe(1);
            expect(openGraphDescriptionCount).toBe(1);
        }
        const structuredData = page.locator('script[type="application/ld+json"]');
        for (let index = 0; index < await structuredData.count(); index += 1) {
            await structuredData.nth(index).evaluate((script) => JSON.parse(script.textContent));
        }
        const examples = page.locator('.seo-example img, .showcase-preview-card img, .seo-copy-example img');
        for (let index = 0; index < await examples.count(); index += 1) {
            const example = examples.nth(index);
            await example.scrollIntoViewIfNeeded();
            await expect.poll(() => example.evaluate((image) => image.naturalWidth)).toBeGreaterThan(0);
            await expect(example).toHaveAttribute('alt', /.+/);
        }
        const internalLinks = await page.locator('a[href]').evaluateAll((anchors) => Array.from(new Set(
            anchors
                .filter((anchor) => !anchor.hasAttribute('download'))
                .map((anchor) => anchor.href)
                .filter((href) => new URL(href).origin === window.location.origin)
        )));
        for (const href of internalLinks) {
            const linkedPage = await page.request.get(href);
            expect(linkedPage.ok(), `${route} link ${href} should load`).toBeTruthy();
        }
    }
});

test('favorite controls remain usable without horizontal overflow on mobile', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');
    await page.getByRole('tab', { name: 'Logo' }).click();
    await page.getByRole('button', { name: 'Add Forest Light to favorites' }).click();
    const dimensions = await page.evaluate(() => ({
        viewport: document.documentElement.clientWidth,
        content: document.documentElement.scrollWidth
    }));
    expect(dimensions.content).toBeLessThanOrEqual(dimensions.viewport);
});

test('sample photo library is searchable, filterable, credited, and selectable', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');
    await expect(page.locator('.sample-img')).toHaveCount(29);
    await expect(page.locator('.sample-photo-credit')).toHaveCount(29);
    await expect(page.locator('#sampleImageCount')).toHaveText('29 of 29 photos');
    await page.locator('#sampleLibraryPanel > summary').click();
    const unavailableRemotePhotos = await page.evaluate(async () => {
        const remotePhotos = window.TEXTBI_SAMPLE_LIBRARY.filter((photo) => photo.src.startsWith('https://'));
        const results = await Promise.all(remotePhotos.map((photo) => new Promise((resolve) => {
            const image = new Image();
            image.crossOrigin = 'anonymous';
            const timeout = window.setTimeout(() => resolve(photo.name), 15000);
            image.onload = () => {
                window.clearTimeout(timeout);
                resolve(null);
            };
            image.onerror = () => {
                window.clearTimeout(timeout);
                resolve(photo.name);
            };
            image.src = photo.thumbnail;
        })));
        return results.filter(Boolean);
    });
    expect(unavailableRemotePhotos).toEqual([]);
    const libraryBounds = await page.locator('.sample-images').evaluate((grid) => ({
        width: grid.clientWidth,
        contentWidth: grid.scrollWidth,
        overflowY: getComputedStyle(grid).overflowY
    }));
    expect(libraryBounds.contentWidth).toBeLessThanOrEqual(libraryBounds.width);
    expect(libraryBounds.overflowY).toBe('visible');
    await page.locator('.sample-img').first().scrollIntoViewIfNeeded();
    const galleryScrollTop = await page.evaluate(() => window.scrollY);
    const firstSampleBounds = await page.locator('.sample-img').first().boundingBox();
    await page.mouse.move(firstSampleBounds.x + firstSampleBounds.width / 2, firstSampleBounds.y + firstSampleBounds.height / 2);
    await page.mouse.wheel(0, 350);
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(galleryScrollTop);

    await page.getByLabel('Category').selectOption('flowers');
    await expect(page.locator('#sampleImageCount')).toHaveText('4 of 29 photos');
    await page.getByLabel('Search photos').fill('Pink Cosmos');
    await expect(page.locator('#sampleImageCount')).toHaveText('1 of 29 photos');
    await expect(page.locator('.sample-photo-card:visible')).toHaveCount(1);
    await expect(page.getByRole('link', { name: /Pink Cosmos/ })).toHaveAttribute(
        'href',
        'https://unsplash.com/photos/pink-and-white-flowers-under-white-sky-during-daytime-kxvn1ogpTtE'
    );
    const pinkCosmos = page.locator('.sample-img[aria-label="Use Pink Cosmos as the background"]');
    await expect.poll(() => pinkCosmos.evaluate((image) => image.naturalWidth)).toBeGreaterThan(0);
    await pinkCosmos.click();
    await expect(page.locator('#editorStatus')).toHaveText('Background image ready.');
    await expect(page.locator('#uploadedImage')).toHaveAttribute('src', /photo-1602615576820-ea14cf3e476a/);
    await page.locator('#downloadBtn').click();
    await page.waitForFunction(() => document.querySelector('#editorStatus').textContent.startsWith('PNG preview ready'));
    await page.locator('#cancelExportBtn').click();

    await page.getByLabel('Search photos').fill('');
    await page.getByLabel('Category').selectOption('travel');
    const canyonRoad = page.locator('.sample-img[aria-label="Use Canyon Road as the background"]');
    await canyonRoad.click();
    await expect(page.locator('#editorStatus')).toHaveText('Background image ready.');
    await expect(page.locator('#uploadedImage')).toHaveAttribute(
        'src',
        /assets\/showcase\/backgrounds\/red-rock-road\.jpg$/
    );
    await expect(canyonRoad).toHaveAttribute('aria-pressed', 'true');
});

test('showcase presents 60 real exports with working category and effect filters', async ({ page }) => {
    const samples = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'assets', 'showcase', 'samples.json'), 'utf8'));
    expect(samples).toHaveLength(60);
    expect(samples.reduce((counts, sample) => {
        counts[sample.category] = (counts[sample.category] || 0) + 1;
        return counts;
    }, {})).toEqual({ wallpaper: 20, logo: 20, banner: 20 });
    expect(samples.find((sample) => sample.category === 'wallpaper')).toMatchObject({
        text: 'TEXTBI',
        imageMask: false,
        colorOne: '#FFD700',
        colorTwo: '#00BFFF',
        textOpacity: 90,
        imageBlend: 4,
        background: 'image',
        imageSource: 'TextBI sample image'
    });
    expect(new Set(samples.filter((sample) => sample.preset).map((sample) => sample.preset))).toEqual(new Set([
        'sunset', 'ocean', 'mono', 'neon', 'rose', 'forest', 'midnight'
    ]));
    expect(new Set(samples.map((sample) => `${sample.colorOne}|${sample.colorTwo}`)).size).toBeGreaterThan(10);
    const gradientSamples = samples.filter((sample) => sample.background === 'gradient');
    expect(gradientSamples.length).toBeGreaterThan(10);
    expect(new Set(gradientSamples.map((sample) =>
        `${sample.backgroundGradientColor1}|${sample.backgroundGradientColor2}`
    )).size).toBeGreaterThan(10);
    for (const sample of gradientSamples) {
        expect(sample.backgroundGradientColor1).toMatch(/^#[0-9A-F]{6}$/i);
        expect(sample.backgroundGradientColor2).toMatch(/^#[0-9A-F]{6}$/i);
        expect(sample.backgroundGradientColor1).not.toBe(sample.backgroundGradientColor2);
    }
    const gradientMaskSamples = samples.filter((sample) =>
        sample.imageMask && sample.maskBackground === 'gradient'
    );
    expect(gradientMaskSamples.length).toBeGreaterThan(1);
    for (const sample of gradientMaskSamples) {
        expect(sample.maskGradientColor1).toMatch(/^#[0-9A-F]{6}$/i);
        expect(sample.maskGradientColor2).toMatch(/^#[0-9A-F]{6}$/i);
        expect(sample.maskGradientColor1).not.toBe(sample.maskGradientColor2);
    }
    expect(samples.every((sample) => sample.textOpacity === (sample.id === '001' ? 90 : 100))).toBe(true);
    expect(samples.filter((sample) => sample.exportFormat === 'image/png')).toHaveLength(4);
    const photoBackedSamples = samples.filter((sample) => sample.backgroundPhoto);
    expect(photoBackedSamples).toHaveLength(31);
    expect(new Set(photoBackedSamples.map((sample) => sample.backgroundPhoto)).size).toBe(12);
    expect(samples.filter((sample) => sample.imageSource === 'TextBI sample image')).toHaveLength(5);
    expect(photoBackedSamples.some((sample) => sample.category === 'wallpaper')).toBe(true);
    expect(photoBackedSamples.some((sample) => sample.category === 'logo')).toBe(true);
    expect(photoBackedSamples.some((sample) => sample.category === 'banner')).toBe(true);
    for (const sample of samples) {
        const file = path.join(__dirname, '..', 'assets', sample.file);
        expect(fs.existsSync(file), sample.file).toBeTruthy();
        const bytes = fs.readFileSync(file);
        expect(sample.width).toBeGreaterThan(0);
        expect(sample.height).toBeGreaterThan(0);
        if (sample.exportFormat === 'image/png') {
            expect(bytes.subarray(0, 8).toString('hex')).toBe('89504e470d0a1a0a');
        } else {
            expect(bytes.subarray(0, 2).toString('hex')).toBe('ffd8');
        }
        if (sample.backgroundPhoto) {
            const photoPath = path.join(__dirname, '..', 'assets', 'showcase', 'backgrounds', sample.backgroundPhoto);
            expect(fs.existsSync(photoPath), sample.backgroundPhoto).toBeTruthy();
            expect(fs.readFileSync(photoPath).subarray(0, 2).toString('hex')).toBe('ffd8');
            expect(sample.imageSource).toBe('Unsplash');
        }
    }
    const transparentMask = samples.find((sample) =>
        sample.category === 'wallpaper' && sample.imageMask && sample.maskBackground === 'transparent'
    );
    expect(transparentMask).toBeTruthy();

    await page.goto('/showcase/');
    await expect(page.getByRole('heading', { name: 'Ideas look better in full color.' })).toBeVisible();
    await expect(page.locator('.sample-card')).toHaveCount(60);
    await expect(page.locator('.hero-art img')).toHaveCount(3);

    for (const image of await page.locator('.hero-art img, .sample-card img').all().then((items) => items.slice(0, 4))) {
        await expect.poll(() => image.evaluate((element) => element.naturalWidth)).toBeGreaterThan(0);
    }
    const previewFramesFit = await page.locator('.hero-art img, .sample-card img').evaluateAll((images) =>
        images.slice(0, 11).every((image) => {
            const imageRect = image.getBoundingClientRect();
            const frameRect = image.parentElement.getBoundingClientRect();
            return imageRect.left >= frameRect.left &&
                imageRect.top >= frameRect.top &&
                imageRect.right <= frameRect.right &&
                imageRect.bottom <= frameRect.bottom;
        })
    );
    expect(previewFramesFit).toBe(true);
    const firstRowActions = await page.locator('.sample-card-actions').evaluateAll((actions) =>
        actions.slice(0, 4).map((action) => action.getBoundingClientRect().top)
    );
    expect(Math.max(...firstRowActions) - Math.min(...firstRowActions)).toBeLessThan(1);
    const transparency = await page.evaluate(async (file) => {
        const response = await fetch(`../assets/${file}`);
        const bitmap = await createImageBitmap(await response.blob());
        const canvas = document.createElement('canvas');
        canvas.width = bitmap.width;
        canvas.height = bitmap.height;
        const context = canvas.getContext('2d');
        context.drawImage(bitmap, 0, 0);
        const pixels = context.getImageData(0, 0, bitmap.width, bitmap.height).data;
        let visiblePixels = 0;
        for (let index = 3; index < pixels.length; index += 4) {
            if (pixels[index] > 0) {
                visiblePixels += 1;
            }
        }
        return {
            cornerAlpha: pixels[3],
            visiblePixels,
            width: bitmap.width,
            height: bitmap.height
        };
    }, transparentMask.file);
    expect(transparency.cornerAlpha).toBe(0);
    expect(transparency.visiblePixels).toBeGreaterThan(0);
    expect(transparency).toMatchObject({ width: 720, height: 1280 });

    await page.getByRole('button', { name: /Wallpapers/ }).click();
    await expect(page.locator('.sample-card')).toHaveCount(20);
    await page.getByRole('button', { name: /Logos/ }).click();
    await expect(page.locator('.sample-card')).toHaveCount(20);
    await page.getByRole('button', { name: /YouTube banners/ }).click();
    await expect(page.locator('.sample-card')).toHaveCount(20);
    await page.getByRole('button', { name: /^All/ }).click();
    await page.getByRole('searchbox', { name: 'Search samples by name or effect' }).fill('TextBI Starter');
    await expect(page.locator('.sample-card')).toHaveCount(1);
    await expect(page.locator('.sample-card h3')).toContainText('TextBI Starter');
    await page.getByRole('searchbox', { name: 'Search samples by name or effect' }).clear();
    await page.getByRole('combobox', { name: 'Filter samples by file format' }).selectOption('image/png');
    const pngCount = samples.filter((sample) => sample.exportFormat === 'image/png').length;
    await expect(page.locator('.sample-card')).toHaveCount(pngCount);
});

test('showcase layout fits small mobile screens', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 800 });
    await page.goto('/showcase/');
    await expect(page.locator('.sample-card')).toHaveCount(60);
    const dimensions = await page.evaluate(() => ({
        viewport: document.documentElement.clientWidth,
        content: document.documentElement.scrollWidth
    }));
    expect(dimensions.content).toBeLessThanOrEqual(dimensions.viewport);
});
