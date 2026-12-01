# Protect `main`: no direct pushes, no merge without approval

GitHub blocks pushes and merges with a **ruleset** (repository settings), not with a workflow:
workflows only run *after* a push. This folder holds the ruleset to import, and
`.github/workflows/guard-main.yml` raises an alarm if anything still reaches `main` without an
approved pull request (for example an admin bypass).

## What the ruleset enforces on `main`
- No direct pushes: every change goes through a **pull request**.
- At least **1 approval** from someone other than the author. A new push after the approval
  needs a new approval.
- All review comments resolved.
- The **CI check `build`** must pass (tests/build), on an up-to-date branch.
- No force-push, no deleting `main`.

## Switch it on (once, needs admin rights on the repository)
1. GitHub → this repository → **Settings → Rules → Rulesets**.
2. **New ruleset → Import a ruleset** and choose `.github/rulesets/protect-main.json`.
3. Check that **Enforcement status = Active**, then click **Create**.

If the import button isn't there: **New branch ruleset**, name it `Protect main`, then:
- **Target branches:** add **Include default branch**.
- Tick **Restrict deletions** and **Block force pushes**.
- Tick **Require a pull request before merging**, with **Required approvals: 1**. Also tick
  **Dismiss stale approvals**, **Require approval of the most recent push** and **Require conversation resolution**.
- Tick **Require status checks to pass** → **Require branches to be up to date**, then add the check `build`.
- Click **Create**.

## Daily workflow afterwards
```
git checkout -b feature/my-change      # never work on main
git push -u origin feature/my-change
```
Then open a **Pull request** on GitHub → a teammate reviews and clicks **Approve** → once CI is
green, **Merge**. A pull request can't be approved by its own author, so someone else must
approve.
