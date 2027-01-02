# TextBI

TextBI is a free, browser-based design studio for creating device wallpapers, custom logos, YouTube channel banners, and text-and-photo artwork. Edit titles, colors, fonts, and backgrounds, then export a full-size PNG or JPEG without installing software.

**Suggested GitHub repository description:**
Free wallpaper, YouTube banner, and text logo maker. Design device artwork online and export PNG or JPEG.

## Features

- **Wallpaper:** Portrait canvases fit the editor preview height; text layers auto-fit when target dimensions change. Export for the current screen, select an Apple phone/tablet resolution, or enter custom dimensions (up to 8192 px per edge); preview on a phone, tablet, or illustrative Mac desktop with desktop items and a bottom Dock. iPhone mockups scale to the selected display size, and models sharing a resolution are identified. Use the rotate icon to compare portrait and landscape phone/tablet mockups without changing exported pixels. Choose Home Screen, Lock Screen, Mac desktop, or Mac login-screen preview in the export simulation; destination choices are saved with the project and never change the exported pixel dimensions. Preview system UI and wallpaper positioning vary by device and settings.
- **Logo:** Create a 1024 × 1024 px design, including transparent PNG backgrounds.
- **YouTube Banner:** Design at 2560 × 1440 px with a centered guide scaled from YouTube's published minimum safe area (about 1544 × 423 px).
- **Responsive editing:** Keep the desktop preview pinned beside the controls while scrolling through settings. New and imported titles fit the canvas automatically; manual resizing can extend beyond the canvas without wrapping or distorting the color groups. Short names use balanced color groups.
- **Custom designs:** Choose sample or local backgrounds; adjust title, typeface, colors, and banner subtitle. The searchable photo library is in its own collapsible panel and scrolls with the page.
- **Image framing:** Reposition and zoom/crop image backgrounds; a small base crop keeps both position sliders useful, and zoom adds more crop room.
- **Undo and redo:** Reverse recent editor changes with the toolbar or Ctrl/Cmd+Z and Ctrl/Cmd+Y shortcuts.
- **Text layers:** Add, duplicate, delete, reorder, and independently position titles and subtitles. Drag layers in the preview with the grab cursor, or use exact coordinates and position sliders.
- **Layout and effects:** Align text, snap dragged layers to the center or a 5% grid, toggle the YouTube safe-area guide, and customize fills, outlines, shadows, and letter spacing. Two-color split paints separate letter groups; Gradient blends colors smoothly.
- **Image blending:** Choose Normal, Screen, Overlay, Multiply, or Hard Light for image backgrounds in every design mode; preview and export use the same blend.
- **Image-filled text:** Clip the wallpaper photo to the title, adjust its opacity, and choose a transparent, solid, or gradient outside background.
- **Project files:** Save a portable JSON project and reopen it later, including uploaded image data. Start a new project to reset the canvas and clear its undo/redo history; save first if you want to keep a copy.
- **Design library:** Save designs with thumbnails in a browser-local library, then reopen, rename, or delete them. Use Save JSON for a portable backup or to move a design to another browser.
- **Autosave and recovery:** The latest draft is stored locally in the browser and restored when you return to the editor.
- **Design styles:** Choose seven customizable color, background, and font presets.
- **Favorite styles:** Star presets and get one-click shortcuts on the next visit. Favorites stay in this browser and are separate from project files.
- **Mobile editing:** Use the sticky, two-column project toolbar and touch-friendly image controls on narrow screens.
- **Private local editing:** Uploaded files are processed in the browser and are not sent to a TextBI server.
- **PNG and JPEG export:** Review the pixel dimensions and file size before downloading. Wallpaper exports include phone/tablet/desktop mockups, logos include square/circular previews, and YouTube banners model centered desktop, tablet, mobile-safe-area, and full-TV crops. The channel-page chrome is illustrative; verify YouTube's upload preview before publishing. Mockups never alter the downloaded artwork. The share composer has editable, friendly captions and recognizable social icons. It sends the exported image through the device share sheet when supported; fallback links open social composers with the editor URL, though some platforms do not accept a prefilled caption. Email opens the device's default mail app, and the copy button provides a fallback if no mail app is configured. Attach the downloaded image yourself. Transparent logo backgrounds are preserved in PNG; JPEG uses a white background instead.
- **Design showcase:** Browse and download 60 real editor exports across wallpaper, logo, and YouTube banner canvases, and filter samples by format or effect.

## Use TextBI

Open the published app, choose a design mode, edit the title and style, and select **Export Image**. The listed pixel dimensions are retained in the downloaded image. Wallpaper mode can detect the current screen, use a supported Apple phone/tablet display resolution, or accept custom dimensions up to 8192 px per edge. Portrait wallpaper canvases fit the editor preview height; zoom changes only the view, not the output size. Choose **Home screen**, **Lock screen**, **Mac desktop**, or **Mac lock screen** in the export simulation; the choice is stored in project data and included in the filename. Export previews can show a phone/tablet screen, an illustrative Mac desktop or login screen, a square/circular logo treatment, or an illustrative YouTube-style channel page; all mockups are preview-only and do not modify downloaded artwork. Use the icon-only **Undo** and **Redo** buttons or Ctrl/Cmd+Z and Ctrl/Cmd+Y to step through changes. Add, duplicate, reorder, drag, or use the position sliders for text layers. Canvas zoom stays inside the preview area; at magnifications above 100%, drag an empty canvas area to pan without moving text. Star a built-in design style to keep a one-click shortcut in browser-local favorites. The editor autosaves a local draft and attempts to recover it when reopened. Choose **Save to library** to keep a design and thumbnail in this browser, then use **Library** to reopen, rename, or delete it. The library is browser-local; use **Save JSON** to create a portable project backup or **Open** to restore a project on another device. Select **New** to clear the current design and its undo/redo history; save first if you want to keep a copy. Project files include uploaded images and should be treated like any other file you save or share. Adjust image position and zoom with Image framing controls when an image background is active; a small base crop keeps both axes useful and zoom adds more room for precise framing. For a logo, choose **Transparent PNG** under Canvas Background when you need transparency. For YouTube banners, the center guide scales YouTube's published minimum safe-area proportions to the 2560 × 1440 canvas; YouTube uses the same uploaded image across devices but shows it differently, so check its current upload previews.

Supported uploads are PNG, JPEG, WebP, and GIF files up to 20 MB. The searchable image picker offers 29 free Unsplash photos across nature, landscapes, flowers, water, travel, architecture, food, cities, and night skies. Photographer links point to source pages where available; the other credits link to the license. Twelve photos are bundled locally, while the rest load from Unsplash.

## Run browser tests

Install the JavaScript test dependency and Chromium once, then run the regression suite:

```powershell
npm ci
npx playwright install chromium
npm test
```

The suite checks favorite persistence and keyboard activation, export dismissal and sharing, PNG/JPEG dimensions and transparency, banner export performance, responsive overflow, page metadata and canonical URLs, robots.txt and sitemap routes, structured data, internal links, and local example images. GitHub Actions runs the same tests on pushes and pull requests.

The 60-file design showcase was exported through the actual editor. Some examples use the editor's sample images; others use bundled Unsplash photos matched to the design subject. Gradient canvas and image-mask examples use varied mixed-color stops. To regenerate it after changing editor rendering or sample definitions, install Playwright Chromium as above and run `npm run showcase:generate`; the command writes compressed image exports and `assets/showcase/samples.json`.

## Search visibility

TextBI has dedicated landing pages for YouTube banners, gaming banners, text logos, transparent PNG text, iPhone wallpapers, and text-behind-image artwork, plus practical design guides. Each landing page explains its specific use case, links directly to the relevant editor, and includes a real example. The [showcase](./showcase/index.html) adds 60 real editor exports and lets visitors find examples by tool, format, or effect. Canonical URLs, descriptive metadata, structured data, and crawlable links support discovery. The editor supports direct mode links such as `?mode=wallpaper`, `?mode=banner`, and `?mode=logo`. Candidate query clusters are recorded in [SEO_KEYWORD_MAP.md](./SEO_KEYWORD_MAP.md); they are not measured search volumes or guaranteed ranking terms.

After publishing SEO changes, submit the sitemap to Google Search Console and Bing Webmaster Tools, request indexing for the canonical home page and landing pages, and verify the pages in URL Inspection or Bing's URL Inspection tool. TextBI also publishes an IndexNow key and submits canonical URLs when this repository is updated. Search engines decide indexing and ranking independently; no sitemap submission, IndexNow notification, or metadata change guarantees inclusion or a position.

The site includes Google Search Console verification metadata, Open Graph and large-image Twitter social cards, structured data, and an image sitemap. After publishing, use Google Search Console and Bing Webmaster Tools to review indexed pages, search queries, and page performance. Prioritize copy and landing-page changes using observed queries and clicks; the keyword map is a hypothesis list rather than measured search-demand data. Its canonical URLs use:

`https://anasjdev.github.io/TEXTBI/`

The editor and landing pages also link to a branded SVG favicon. After publishing content changes, verify ownership in Google Search Console, submit `sitemap.xml`, and use URL Inspection to request a recrawl of changed pages. Google chooses when or whether to display a favicon in search results. GitHub Pages project sites share the host-root `robots.txt` at `https://anasjdev.github.io/robots.txt`; this project repository cannot publish its own host-root robots file. Manage that file from the account's root Pages site if crawl directives are needed. Search engines decide crawling, indexing, and ranking independently; metadata and keyword targeting cannot guarantee inclusion or a position. No live rank tracker, search-volume data, or analytics integration is included.

## Release notes

See [RELEASE_NOTES.md](./RELEASE_NOTES.md) for the current unreleased draft. It has no version or tag assigned.
