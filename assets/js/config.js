/* Alab Partners — central settings. Everything that may change lives here. */
window.LP_CONFIG = {
  company: "Alab Partners",
  founder: "Love Basillote",

  /* Public contact. Leave email empty until the company address exists:
     the contact form then falls back to LinkedIn. */
  email: "love@alabpartners.com",
  phone: "",  // not published (request from Love, Dec 2026)
  linkedin: "https://www.linkedin.com/in/lovebasillote/",

  /* ---- Private workspace (Google sign-in) --------------------------------
     1. https://console.cloud.google.com/apis/credentials → Create credentials
        → OAuth client ID → Web application.
     2. Authorized JavaScript origins: https://alabpartners.com, https://www.alabpartners.com
        (and http://localhost:8765 for local tests).
     3. Enable "Google Sheets API" and "Google Drive API" in the same project.
     4. OAuth consent screen: keep it in "Testing" and add Love's and
        Quentin's Google addresses as test users.
     5. Paste the client ID below.
     6. Love signs in first (the sheet is created in her Drive), clicks
        "Share workspace" to add Quentin, and the sheet ID goes in sheetId.
     Only the Google accounts in allowedEmails / allowedHashes can open the workspace.
     Private data (projects, finances, talents) lives in a Google Sheet created
     in Love's own Drive on first sign-in — never in this public repository. */
  /* Google Cloud project "alab-partners-workspace" (consent screen in Testing).
     Origins: alabpartners.com, www, quentin-ravignan.github.io, localhost:8765. */
  googleClientId: "696684037337-oqq3fvuuou1q9c19r986icnbbehpd3eu.apps.googleusercontent.com",
  /* ID of the shared workspace Google Sheet (from its URL, or from the
     "Share workspace" window). Empty = each account gets its own sheet. */
  sheetId: "",
  allowedEmails: [
    // "someone@gmail.com"  (plain addresses also work, but they are public here)
  ],
  /* SHA-256 of each allowed email, lower-cased. To add someone, in a terminal:
     printf '%s' 'name@example.com' | sha256sum */
  allowedHashes: [
    "d313df915e919bb0377a654fbc078f7561e791605dada2214e9f1112bd91e1b5", // Love
    "26ac46e01744e1b6a6fab6911bdde6528d22635a28805a378884e604a627e38a", // Quentin
    "411f1e5a99a47ca0ca236dcd39dcb8f576d0922ca54426afc31dac6ca5e1f683", // Quentin (Gmail)
  ],
  sheetName: "Alab Partners — Private workspace",
};
