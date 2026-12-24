# Improve the harness

Run this at Deploy, after the review fixes and before the merge.

1. Look at what went wrong on this change: the review's findings in `docs/changes/<branch name>/review.md`, what the person corrected and what the checks caught. `git log --stat main..HEAD` shows what each stage changed. Commits after Build, other than this step's, show what had to be fixed.
2. For a mistake that has happened twice, add the correction to AGENTS.md or docs/REVIEW.md, or suggest a change to docs/STANDARDS.md for the person to make. If a tool can catch it, add it to the checks instead. If nothing happened twice, add no rule and say so. A rule made from one slip adds noise.
3. Remove anything out of date.
4. Tell the person what you found, what you changed, and anything you looked for but couldn't see.
5. Improve this file, so that the next round makes a better change. Keep this as the last step.
