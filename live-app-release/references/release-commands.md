# Release commands

Exact copy-paste commands for both hosts. Replace `<project-dir>` with the absolute path to the project, for example `/Users/anthony/Projects/morning-prayer-app`. Every Firebase command uses the mandatory npx cache pattern from `anthony-mac-environment`; never run a bare `firebase deploy` in a shared project (see `lv-zion-firebase-apps` for which Firebase projects are shared).

## Who runs what

- **Coordinator runs directly**: everything below except the promote-to-live command and the production redeploy in the rollback checklist. Those are release-boundary actions and stay with whoever is holding the release conversation with Anthony, never handed to an executor lane to run unsupervised.
- **Never delegated to an executor**: `hosting:channel:deploy live` (Firebase promote), `firebase deploy --only hosting` against the production target, `vercel --prod` or `vercel alias` pointed at the bare production domain, and any command in the rollback checklist. An executor may prepare the branch and open the pull request; a human-directed step promotes or rolls back production.

## Firebase Hosting

All commands run from `<project-dir>`.

### Deploy the branch to the `next` preview channel (mode B), 30 day expiry

```
cd <project-dir>
npm_config_cache=/tmp/npm-cache npx -y firebase-tools@latest hosting:channel:deploy next --expires 30d --only hosting
```

### Renew the `next` channel before it expires

```
cd <project-dir>
npm_config_cache=/tmp/npm-cache npx -y firebase-tools@latest hosting:channel:deploy next --expires 30d --only hosting
```

### Check the `next` channel's current URL and expiry

```
cd <project-dir>
npm_config_cache=/tmp/npm-cache npx -y firebase-tools@latest hosting:channel:list
```

### Promote to live (mode A, full replace)

```
cd <project-dir>
npm_config_cache=/tmp/npm-cache npx -y firebase-tools@latest deploy --only hosting
```

Confirm the current Firebase project target first with `firebase use` (prefixed the same way) if the project has more than one target, and confirm the deploy scope matches the project's documented narrow scope (hosting only, never functions or rules from a repository that does not own them).

### Delete the `next` channel after promoting or abandoning it

```
cd <project-dir>
npm_config_cache=/tmp/npm-cache npx -y firebase-tools@latest hosting:channel:delete next
```

## Vercel (Next.js)

All commands run from `<project-dir>`. `<project>` is the Vercel project name, for example `mothers-love`.

### Deploy the branch (does not touch production)

```
cd <project-dir>
git checkout <branch-name>
npm_config_cache=/tmp/npm-cache npx -y vercel@latest deploy --yes
```

This prints a unique preview deployment URL. Keep it for the alias step.

### Alias the branch deploy to a stable next hostname (mode B)

```
cd <project-dir>
npm_config_cache=/tmp/npm-cache npx -y vercel@latest alias set <preview-deployment-url> <project>-next.vercel.app
```

### Promote to production (mode A, full replace)

```
cd <project-dir>
git checkout main
git merge <branch-name>
npm_config_cache=/tmp/npm-cache npx -y vercel@latest deploy --prod --yes
```

Or, to promote the exact preview build already verified rather than a fresh build from main:

```
npm_config_cache=/tmp/npm-cache npx -y vercel@latest promote <preview-deployment-url>
```

### Remove the next alias after promoting or abandoning it

```
cd <project-dir>
npm_config_cache=/tmp/npm-cache npx -y vercel@latest alias rm <project>-next.vercel.app
```

Confirm before removing, `vercel` prompts for a yes/no; answer yes only after Anthony has confirmed the promote or rollback decision.

### Roll back production on Vercel (mode A already promoted)

```
cd <project-dir> && npx vercel ls
cd <project-dir> && npx vercel rollback <previous deployment URL or id>
```

`vercel rollback` restores the previous production artifact without a rebuild, which is faster and safer than redeploying the prior commit. Never delegated; the coordinator runs it after Anthony confirms the rollback.

