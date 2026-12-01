# Alab Partners

Site of Alab Partners (Love Basillote) — education & human capital consulting in Asia.

- `index.html` — public one-pager (what we do, founder, selected work, partners, contact)
- `espace/` — private workspace (Google sign-in, Love only): Projects, Finances (Excel import of the tracking workbook + charts), Tenders & calls, Talent pool, Love Coconut
- `coconut/` — Love Coconut, sponsor a dwarf coconut tree in Barangay Nato, Esperanza, Agusan del Sur (1.25 ha, 231 trees) — prototype, EN/FIL (`banana/` redirects here)
- `scripts/fetch_funding.py` + `.github/workflows/veille.yml` — daily scan of education tenders/calls in Asia → `data/funding.json` (public data only)

## Setup of the private workspace
Edit `assets/js/config.js`: `googleClientId` (Google Cloud OAuth client, origin `https://quentin-ravignan.github.io`, Sheets + Drive APIs enabled) and `allowedEmails` (Love's Gmail).
Private data lives in a Google Sheet created in Love's own Drive on first sign-in, never in this repository.
Preview with fictional data: `espace/?demo`.
