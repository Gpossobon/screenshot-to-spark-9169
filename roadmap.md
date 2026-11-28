# Roadmap
- [ ] Connect all README endpoints to the app: account/session, academic profiles, teams/integrants, events/news, race starts, catalogs, registrations and service health.
- [ ] Restore account forms and API-verified private pages; remove direct Firestore calls.
- [ ] Verify real API login, profile write/read, catalog and results through the app using a disposable test account.
- [ ] Load every team — blocked externally: GET /equipes returns five; README promises a complete unpaginated list.
- [ ] Captain requests/approvals and approved-only creation — blocked externally: no approval/status/admin-identity endpoints in README. Never bypass approval.
- [ ] Overall championship scoring — blocked externally: README supplies distances, DNS/no-show but no points or championship formula.
- [ ] Member removal — blocked externally: README has addition and replacement, no removal endpoint.
- [ ] Confirm registration attendance — blocked externally: README says PUT /inscricoes/:id always returns 403.
- [ ] Admin email notices — deferred until a user-owned email domain and captain-request endpoint are supplied.
