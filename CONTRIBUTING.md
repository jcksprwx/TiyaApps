# Contributing to Tiya Apps

Thank you for helping grow **Tiya Apps**!

## Adding or Updating an Application

1. Fork this repository and create a new branch.
2. Add or edit a JSON file in `content/apps/<slug>.json`.
3. Verify every fact directly against the upstream project:
   - Official GitHub repository URL (`https://github.com/<owner>/<repo>`)
   - Accurate license SPDX identifier
   - Actual supported platforms
   - Honest description and features (no invented claims)
4. Add an icon to `public/assets/logos/<slug>.svg` (or `.png` / `.webp`).
5. Run checks locally:
   ```bash
   npm run validate
   npm run check:assets
   npm test
   npm run build
   ```
6. Open a pull request describing your change.

## Reporting Incorrect Information

Open an issue with the application name, page URL, and the official source proving the correction.
