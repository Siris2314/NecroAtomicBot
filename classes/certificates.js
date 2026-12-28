// Trusts the certificates of the operating system as well as the ones built into Node and yt-dlp.
// Antivirus programs and company networks that scan secure connections add their own certificate there,
// and without it YouTube and other sites fail with "unable to get local issuer certificate".
const fs = require("node:fs");
const path = require("node:path");
const tls = require("node:tls");

const FILE = path.resolve(process.env.DATA_DIR || "data", "certificates.pem");

/** Node older than 22.15 cannot read the system's certificates: null leaves everything as it was. */
const certificates = tls.getCACertificates
  ? [...new Set([...tls.getCACertificates("default"), ...tls.getCACertificates("system")])]
  : null;

if (certificates) tls.setDefaultCACertificates?.(certificates);

let written = false;

/** Arguments and environment that make yt-dlp use the same certificates. */
function forYtDlp() {
  if (!certificates || process.env.SSL_CERT_FILE) return { args: [], env: process.env };
  if (!written || !fs.existsSync(FILE)) {
    fs.mkdirSync(path.dirname(FILE), { recursive: true });
    fs.writeFileSync(FILE, certificates.join("\n"));
    written = true; // once per start, because the system's certificates can change
  }
  return { args: ["--compat-options", "no-certifi"], env: { ...process.env, SSL_CERT_FILE: FILE } };
}

module.exports = { forYtDlp };
