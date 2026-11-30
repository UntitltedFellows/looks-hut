# LOOKS HUT

Fashion storefront, glasses camera preview and owner dashboard.

## Current repository status

This repository currently contains the Vercel routing deployment. The complete application source and product assets are still pending transfer because the source workspace went offline during upload. The working application remains on its existing Sites/Cloudflare origin.

## Vercel deployment

Import this repository with root directory `deploy/vercel`. No install or build command is required; output directory is `public` and framework is Other.

Public routes proxy to https://looks-hut-studio.opaldeck64.chatgpt.site. `/looks-hut-admin` opens the existing protected owner dashboard at the canonical backend origin, preserving its verified sign-in and same-origin API access. The storefront and admin are intended to share the same repository once the full source transfer finishes. Her admin account email remains pending.

Database records and uploaded images remain in the existing D1/R2 resources. This is a Vercel routing gateway, not a native Vercel migration. Git pushes update the gateway configuration; application changes still require the Sites publication workflow. No customer records, credentials or private environment files belong in this public repository.
