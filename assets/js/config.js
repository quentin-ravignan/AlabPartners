/* Alab Partners — central settings. Everything that may change lives here. */
window.LP_CONFIG = {
  company: "Alab Partners",
  founder: "Love Basillote",

  /* Public contact. Leave email empty until the company address exists:
     the contact form then falls back to LinkedIn. */
  email: "love@alabpartners.com",
  phone: "+63 917 677 8788",
  linkedin: "https://www.linkedin.com/in/lovebasillote/",

  /* ---- Private workspace (Google sign-in) --------------------------------
     1. https://console.cloud.google.com/apis/credentials → Create credentials
        → OAuth client ID → Web application.
     2. Authorized JavaScript origins: https://quentin-ravignan.github.io
        (and http://localhost:8765 for local tests).
     3. Enable "Google Sheets API" and "Google Drive API" in the same project.
     4. Paste the client ID below.
     Only the Google accounts listed in allowedEmails can open the workspace.
     Private data (projects, finances, talents) lives in a Google Sheet created
     in Love's own Drive on first sign-in — never in this public repository. */
  googleClientId: "",
  allowedEmails: [
    // "love.xxx@gmail.com"
  ],
  sheetName: "Alab Partners — Private workspace",
};
