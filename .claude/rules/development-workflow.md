# Development Workflow

> [SPEC.md](../../SPEC.md) is the source of truth for behaviour, data and build order. This file covers how each feature is built. See [git-workflow.md](./git-workflow.md) for commits.

Build **one feature at a time** from SPEC.md section 12, in order. Never start the next one until the owner says so.

## Feature Implementation Workflow

1. **Agree**
   - Read the spec sections the feature touches
   - Write a short note on what the feature will and will not include, and wait for the owner to agree
   - Identify dependencies and risks. If the feature is too big to review in one sitting, propose a split

2. **Research & Reuse**
   - **Existing code first:** check this repository, then the owner's earlier projects (odin is in `../social-media`), for a pattern to follow
   - **Library docs second:** use the Context7 MCP server (`resolve-library-id`, then `query-docs`) to confirm API behavior and version-specific details. Fall back to primary vendor docs when Context7 has no match
   - **Check npm** before writing utility code. Prefer battle-tested libraries over hand-rolled solutions

3. **Build with TDD**
   - Write tests first (RED)
   - Implement to pass tests (GREEN)
   - Refactor (IMPROVE)
   - Verify 80%+ coverage
   - Build only the agreed feature, and leave the app working

4. **Code Review**
   - Review the code immediately after writing it
   - Use the `react-reviewer` agent for `.tsx` changes
   - Use the `security-reviewer` agent for changes to endpoints, database queries, fetching, uploads, AI requests, agent connections or secrets
   - Address CRITICAL and HIGH issues, and fix MEDIUM issues when possible

5. **Hand Over and Stop**
   - Verify that tests, lint and type checks pass
   - Explain how to try the feature, what was tested and anything left out
   - Wait for the owner's review. Do not commit yet

6. **Record**
   - Once the owner approves, tick the feature off in SPEC.md section 12 and commit it as its own commit
   - Push only when the owner asks

If a decision changes the spec along the way, update SPEC.md too.
