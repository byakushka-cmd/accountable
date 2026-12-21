# Review policy

Every change is reviewed against this policy before it merges. The reviewer reports its findings and doesn't change any code.

## Passes

Make a separate pass over every change for each of these:

- **Bugs:** the code does what it's meant to, including when something goes wrong.
- **Security:** no secrets or personal data are exposed, and nobody can do what they shouldn't.
- **Matches spec.md and plan.md:** the change does what those documents say, with nothing missing and nothing extra.

## Important

An Important finding must be fixed before the change merges. A finding is Important if the change breaks behavior that should work, leaks data or breaks a rule in AGENTS.md.

## Nits

A nit is a small point, such as style or naming, that doesn't block the merge. Report at most five per review.
```

### Review the branch

Start a fresh session (`/clear` in Claude Code), then:

```
Review this branch against main with docs/REVIEW.md. Report only, skip style.
```

Ask your agent to fix the Important findings, then use your judgment to spot check the fixes.

```
git add .
git commit -m "Deploy: review fixes"
```

### Merge it

Run `npm test` and check it passes after the fixes. Then merge the branch into your `main` and delete it:

```
git checkout main
git merge mvp
git branch -d mvp
```

`git log --oneline` now shows your commits from Plan to Deploy, newest at the top.

## Stage 6: Maintain

Start Accountable the way `docs/STATUS.md` says and use it like a salesperson would: add a deal, move it along the pipeline and log a follow-up. Note what's missing or wrong, then:

```
Here's what I noticed using the app: [your notes]. Add these to docs/STATUS.md under Ideas for later, one line each.
```
