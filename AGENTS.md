# moleni.se

Read `README.md` for the live routes, local preview, the photo boundary and the production workflow. This is a static site. Keep it usable on narrow and wide screens and use browser APIs and the existing Python standard-library build.

Protect the source photos and all form responses. The public GitHub repo contains only site source, the existing invitation assets and the index of web copies. Keep the approved web copies in the separate GitHub Release. Never commit original photos, response files, private links or credentials. Verify the archive digest and photo list before publication.

Preserve the invitation at `/inbjudan/` with OSA closed, and keep `https://moleni.se/` as the thank-you-card destination. Only `master` may deploy to production. Verify the exact deployed revision and the public routes after publication.
