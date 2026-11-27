# Roadmap
- [ ] Load every team on /equipes — blocked: README defines GET /equipes as an unpaginated full list, but the API returns only five; needs the API route/controller/service/repository source to remove the backend limit.
- [x] Remove Firebase authentication; login uses the external API only, without bypassing private data security.
- [ ] Restore signup, password recovery and private team pages — blocked: needs API endpoints for verified identity, signup, password recovery and protected data access.
- [x] "Você é o capitão?" on Complete seu cadastro, pending approval
- [x] Admin approvals page (/aprovacoes), only approved captains create teams
- [ ] Email to the admin on each new captain request — blocked: needs an email domain the user owns
