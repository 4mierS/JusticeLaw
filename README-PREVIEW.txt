JUSTICELAW - WINDOWS PREVIEW (NO DOCKER / NO POSTGRESQL)

1. Extract the ZIP to a folder, e.g. C:\projects\JusticeLaw-Preview
2. Double-click START-PREVIEW.bat
3. If your browser opens before Vite is ready, refresh after a few seconds.
4. The preview URL is http://localhost:5173/
5. Keep the command window open; Ctrl+C stops the preview.

WHAT WORKS:
- Public website, navigation, animations, responsive styles
- Fictional sample lawyer profiles and sample blog articles
- No Docker, PostgreSQL, or backend needed for public-page preview

WHAT DOES NOT WORK IN PREVIEW:
- Login, registration, contact/consultation submissions, case dashboards
- Real database storage, appointments, document uploads, messaging
- Real lawyers, real testimonials, or real legal content
- Do not enter real personal data. Forms intentionally reject submissions.

The original backend/ directory is preserved for later full-stack development.
The original frontend can be run in full-stack mode with npm.cmd run dev
(without START-PREVIEW.bat), but it then requires the real backend.

If port 5173 is already occupied, close the previous Vite terminal first.
