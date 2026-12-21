# Darkside Studio CRM

An iPhone-friendly, installable web app for managing artist relationships, studio projects, bookings, a lead pipeline, and follow-ups.

## Run locally

Serve this directory over HTTP (for example, `python3 -m http.server 8000`) and open it in a browser. The app uses browser storage and does not require a build step or external packages.

## Install on iPhone

The app must be served from an HTTPS URL to install. Open the URL in Safari, tap **Share**, then **Add to Home Screen**. The app shell is cached for offline use after the first visit.

## Current data storage

This MVP stores records in the browser's local storage on the current device. It does not yet sync between devices or provide an account, backups, or exports. The initial sample artists and sessions are fictional examples and can be removed or replaced. Do not use this as the only copy of important studio records until backup and sync are added.
