# Security Policy

## Reporting a Vulnerability

If you discover a security issue in the Tiya Apps website, GitHub Actions workflows, or catalog entries (such as a malicious or hijacked download link), please report it promptly by opening a private security advisory in GitHub or contacting the repository maintainers.

## Security Practices

- Static-first architecture with no backend database or user authentication.
- No GitHub tokens or secrets are ever exposed to client-side code.
- Release notes Markdown is sanitized with `sanitize-html` before rendering.
- Automated sync only accepts HTTPS download URLs hosted on `github.com` or `*.githubusercontent.com`.
- Strict HTTP security headers and Content Security Policy are configured in `public/_headers`.
- GitHub Actions workflows use least-privilege permissions.
