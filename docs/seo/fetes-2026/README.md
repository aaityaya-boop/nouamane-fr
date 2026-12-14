# Les Fêtes NAY 2026: SEO, AEO and GEO

The event pages: `/fr/noel`, `/en/noel`, `/ar/noel` (main page) and `/{fr,en,ar}/roue-des-fetes` (wheel).
`/nouvel-an-2027` already redirects permanently to `/noel`.

## Keyword map

`mots-cles-fetes-nay-2026.csv` lists **75,836 keywords** (FR 42,274 · AR 20,116 · EN 13,446) with their group, intent, priority and target page.
Regenerate it with `node scripts/seo/generate-fetes-keywords.mjs`. `resume.json` holds the counts.

- **What it is:** a list of search variants built from the real catalogue. It combines promotions, prices, originals, testers, gifts, gift sets and Darija, with the occasions (Noël, Nouvel An 2027, réveillon, Bonana, رأس السنة…), 35 Moroccan cities, audiences (for her, for him, for mum…), 36 brands and 60 best-selling perfumes, plus questions for answer engines.
- **What it is not:** a list to paste into the pages. Google penalises keyword stuffing. The pages target the head terms (P1) in their titles, headings and texts. The long tail is reached through those pages, the FAQ and the product pages.
- **How to use it:** in Google Search Console → Performance, filter by page `/noel`. Compare the real queries with the P1 and P2 groups of the CSV, and add a FAQ answer or a sentence to the guide for any big group that has no impressions.

## What the pages do

| Need | Where |
|---|---|
| Title and description with the searched words first, per language | `src/lib/noelSeo.server.ts` (NOEL_META, WHEEL_META) |
| Indexed from now until the end of the event, even while the event is still off in the admin | `noelIndexable()` |
| "Up to −X%" taken from the real prices | `noelHeadlinePct()` |
| hreflang fr-MA / en-MA / ar-MA + x-default, the same as the sitemap | `eventAlternates()` |
| One H1 with the keywords (the hero line under "Les Fêtes NAY") | `NoelEventPage.tsx`, `seoH1` in `noelCopy.ts` |
| Gift guide (for her, for him, small budget, gift sets) linking to the shop pages, plus delivery cities | `guide*` in `noelCopy.ts` |
| 11 FAQ answers, the same on the page and in FAQPage structured data | `noelFaq()` |
| Structured data: CollectionPage + ItemList of the deals, BreadcrumbList, FAQPage | `src/app/[locale]/noel/page.tsx` |
| Event products: offer valid until the end of the event, regular price as strikethrough price | `src/app/[locale]/product/[slug]/page.tsx` |
| AI assistants (ChatGPT, Perplexity, Claude…): event section in `/llms.txt`, rebuilt every hour | `src/app/llms.txt/route.ts` |
| Sitemap: `/noel` 0.95, `/roue-des-fetes` 0.8 | `src/app/sitemap.ts` |

No Event or SaleEvent markup is used: Google's guidelines forbid marking a sale as an event.

## After the deploy

1. **Search Console → URL inspection:** request indexing for `https://nayparfum.ma/fr/noel`, `/ar/noel` and `/en/noel`, then for the three `/roue-des-fetes` pages.
2. **Search Console → Sitemaps:** resubmit `sitemap.xml`.
3. **Bing Webmaster Tools:** submit the same URLs. Bing feeds ChatGPT search and Copilot.
4. **Share `/fr/noel` and `/ar/noel`** on Instagram, Facebook, TikTok and WhatsApp. Links and clicks speed up indexing.
