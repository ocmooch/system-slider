---
name: git-flow
description: Branching and merge workflow for system-slider. Auto-invokes for any git operation involving branching, PRs, or merges. Defines the canonical promotion path: feature → dev → main.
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
2. Push feature branch to remote: `git push origin feature/<name>`
3. Open PR targeting `dev`
4. After merge: pull `dev` locally, confirm it looks right
5. When ready to promote: open a second PR from `dev` → `main`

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

A git operation is complete when the target branch (dev or main) has been updated on remote and the working tree is on the correct branch for the next intended task.
