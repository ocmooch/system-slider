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
2. **Check for validation prerequisites** — inspect the diff for change types and note any validation needs in the session summary; do not invoke other skills or run evaluations:
   - Skill files modified → surface in summary: skill-eval recommended
   - Artifact files modified → surface in summary: browser verification recommended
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

## Session summary

Deliver an inline summary at the close of every git-flow run:

- **Actions taken** — branches created, commits made, PRs opened/merged, syncs performed
- **Pending validation** — any non-git requirements observed from the diff (skill-eval needed, browser verification needed, etc.) to be addressed by the user or another agent
- **Final state** — current branch and working tree status at exit

Keep the summary in bullet form. Do not invoke other skills or take non-git actions — surface them here instead.

---

## Exit condition

A git workflow operation is complete when:
1. All requested git operations have been executed
2. The PR targeted `dev`, not `main`
3. The feature branch has been merged and the target branch is updated on remote
4. The local working tree is checked out to `dev` (or `main` if this was a `dev` → `main` promotion)
5. A session summary was delivered covering actions taken, any pending validation needs, and final working tree state
