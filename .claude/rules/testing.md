# Testing Requirements

## Minimum Test Coverage: 80%

Test Types (ALL required):

1. **Unit Tests** - Individual functions, utilities, components
2. **Integration Tests** - API endpoints, database operations
3. **E2E Tests** - The four main flows in SPEC.md section 3, with Playwright, both with and without AI

SPEC.md section 11 lists what else must be tested.

## Test Database (CRITICAL)

The tests empty the database they run against, and the owner's real job search data is on this computer.

- Tests use `DATABASE_URL_TEST`, NEVER `DATABASE_URL`
- They must refuse to start if `DATABASE_URL_TEST` is missing or points to the same database as `DATABASE_URL`
- NEVER weaken or bypass that check to make tests run

## External Services

Automated tests never contact job sources or AI providers. Source adapters run against saved sample responses.

### Manual Browser Checks

Once `apps/web` exists, use the Playwright MCP server to check UI changes in a real browser against the dev servers. This is a manual check and does not replace the Playwright E2E specs. The dev servers may hold real data, so do not delete or overwrite existing records.

## Test-Driven Development

MANDATORY workflow:

1. Write test first (RED)
2. Run test - it should FAIL
3. Write minimal implementation (GREEN)
4. Run test - it should PASS
5. Refactor (IMPROVE)
6. Verify coverage (80%+)

## Troubleshooting Test Failures

1. Check test isolation
2. Verify mocks are correct
3. Fix implementation, not tests (unless tests are wrong)

## Test Structure (AAA Pattern)

Prefer Arrange-Act-Assert structure for tests:

```typescript
test("calculates similarity correctly", () => {
  // Arrange
  const vector1 = [1, 0, 0];
  const vector2 = [0, 1, 0];

  // Act
  const similarity = calculateCosineSimilarity(vector1, vector2);

  // Assert
  expect(similarity).toBe(0);
});
```

### Test Naming

Use descriptive names that explain the behavior under test:

```typescript
test("returns an empty inbox when no postings pass the filters", () => {});
test("throws an error when the API key is missing", () => {});
test("falls back to the keyword score when AI is unavailable", () => {});
```
