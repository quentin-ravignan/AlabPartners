# Alab Partners

Site of Alab Partners (Love Basillote) — education & human capital consulting in Asia.

- `index.html` — public one-pager (what we do, founder, selected work, partners, contact)
- `espace/` — private workspace (Google sign-in, Love and Quentin): Projects, Finances (Excel import of the tracking workbook + charts), Tenders & calls, Talent pool, Cocolove
- Cocolove (coconut-tree sponsorship) now lives in its own repository: https://github.com/quentin-ravignan/Cocolove — `coconut/` and `banana/` only redirect there
- `scripts/fetch_funding.py` + `.github/workflows/veille.yml` — daily scan of education tenders/calls in Asia → `data/funding.json` (public data only)

## Setup of the private workspace
Edit `assets/js/config.js`: `googleClientId` (Google Cloud OAuth client, origin `https://quentin-ravignan.github.io`, Sheets + Drive APIs enabled) and `allowedEmails` (Love's Gmail).
Private data lives in a Google Sheet created in Love's own Drive on first sign-in, never in this repository.
Preview with fictional data: `espace/?demo`.
