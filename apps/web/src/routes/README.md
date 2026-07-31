# Routing conventions

Keep routing infrastructure in this folder and feature behavior in pages or
hooks.

- Add URL patterns and builders to `paths.ts`; do not repeat route strings in
  feature code.
- Register the lightweight route shape in `router.tsx` and lazy-load page
  implementations.
- Validate route search parameters with Zod in `search-params.ts` before they
  reach queries or UI state.
- Keep navigation and search-parameter orchestration in focused hooks under
  `src/hooks`.
- Every route tree must retain a root error boundary and a catch-all not-found
  route so failures never render an empty page.
- Client-side redirects use React Router navigation. Use full document
  navigation only when leaving the application, such as an OAuth redirect.
- Route guards improve navigation UX only. Protected API endpoints must still
  enforce authentication and authorization on the server.
