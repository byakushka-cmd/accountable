# Improve the harness

Run this at Deploy, after the review fixes and before the merge.

1. Look at what went wrong on this change: the review's findings in `docs/changes/<branch name>/review.md`, what the person corrected and what the checks caught. `git log --stat main..HEAD` shows what each stage changed. Commits after Build show what had to be fixed, apart from edits to the harness docs (AGENTS.md, docs/REVIEW.md, this file), which come from this step. If `review.md` is missing, ask the person for the findings rather than guessing them from the fixes. If they don't have them, review the branch again with docs/REVIEW.md, save the result as `review.md`, and say in step 4 that it is a second review.
2. For a mistake that has happened twice, on this change or in an earlier change's `review.md` under `docs/changes/`, add the correction to AGENTS.md or docs/REVIEW.md, or suggest a change to docs/STANDARDS.md for the person to make. If a tool can catch it, add it to the checks instead. If nothing happened twice, add no rule and say so. A rule made from one slip adds noise.
3. Remove anything out of date. Check that the files, commands and names the harness docs mention still exist.
4. Tell the person what you found, what you changed, and anything you looked for but couldn't see. Ask them to commit this step on its own, so the next round can tell its edits from the fixes.
5. Improve this file, so that the next round makes a better change. Keep this as the last step.
