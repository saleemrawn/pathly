# Git Workflow

## Commit Message Format

```
<type>(<scope>): <description>

<optional body>
```

Types: feat, fix, refactor, docs, test, chore, perf, ci

Scope is the package being changed, e.g. `feat(api): …`, `fix(web): …`, `chore(shared): …`. Leave it out when a change covers the whole repository, e.g. `docs: …`.

## Important Notes

- DO NOT commit until the owner has reviewed and approved the feature
- Each approved feature is its own commit
- DO NOT add authors to git commit message
- DO NOT add co-authors to git commit message
- Optional body should be written in bullet-points

## Pull Request Workflow

When creating PRs:

1. Analyze full commit history (not just latest commit)
2. Use `git diff [base-branch]...HEAD` to see all changes
3. Draft comprehensive PR summary
4. Include test plan with TODOs
5. Push with `-u` flag if new branch

> For the full development process (planning, TDD, code review) before git operations,
> see [development-workflow.md](./development-workflow.md).
