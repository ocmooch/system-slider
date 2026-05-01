---
name: git-flow
description: Branching and merge workflow for system-slider. Auto-invokes for any git operation involving branching, pushing a feature branch to remote, PRs, or merges. Defines the canonical promotion path: feature → dev → main.
---

Canonical git workflow for system-slider. Applies to all branching, PR, and merge operations. Supersedes any memory-based guidance on git process.

---

## Branch model

```
main        ← stable; receives merges from dev only
  └── dev   ← integration; receives merges from feature branches only
        └── feature/<name>   ← all experimental work; always cut from dev
```

---

## Rules

1. **Feature branches are always cut from `dev`** — never from `main`
2. **PRs always target `dev`** — never `main` directly
3. **`dev` → `main` is a separate, explicit promotion step** — only after confirming dev is working
4. **"Push to dev" means merge a feature branch into `dev`** — not pushing commits directly to `dev`
5. **"Push to main" means promote `dev` into `main`** — always a distinct step, never implicit

---

## Workflow

### Starting work

```bash
git checkout dev
git pull origin dev
git checkout -b feature/<name>
```

### Finishing work

1. Commit changes on the feature branch
2. **Validate before promoting** — run any applicable tests or evaluations on the feature branch before opening a PR:
   - For skill changes: run `/skill-eval <skill-name>` and resolve all high-severity gaps
   - For artifact changes: open the artifact in a browser and verify the golden path
   - Do not open a PR until validation is complete
3. Push feature branch to remote: `git push origin feature/<name>`
4. Open PR targeting `dev`
5. After merge: pull `dev` locally, confirm it looks right
6. When ready to promote: open a second PR from `dev` → `main`

### Syncing after a merge

```bash
git checkout dev
git pull origin dev
```

### Promoting dev to main

```bash
# Only after confirming dev is stable
gh pr create --base main --head dev --title "<title>"
```

---

## Naming

- Feature branches: `feature/<short-descriptor>` (e.g. `feature/git-flow-skill`)
- No special naming for hotfixes or releases at this stage — everything flows through dev

---

## Exit condition

A git workflow operation is complete when:
1. Validation was completed on the feature branch before the PR was opened (skill-eval for skill changes; browser verification for artifact changes)
2. The PR targeted `dev`, not `main`
3. The feature branch has been merged and the target branch is updated on remote
4. The local working tree is checked out to `dev` (or `main` if this was a `dev` → `main` promotion)
