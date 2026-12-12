# Lapse

Lapse is a MERN app that tracks items that expire: SSL certificates, domains, API keys, licences and cloud credits. It shows who owns each item and sends alerts before the item expires.

Stack: MongoDB (Atlas), Express, React (Vite + Tailwind CSS), Node.js. JavaScript only (no TypeScript).
Deploy: Atlas + Render (API) + Vercel (client).
Full API design: [docs/api.md](docs/api.md).

---

## Workflow rules

1. **Review gate.** Write one file at a time. Stop and wait for my review. Continue only after I approve the file.
2. **Reply style.** Write replies in ASD-STE100 Simplified Technical English. Keep them short and to the point.
3. **Explain each file.** After you write a file, give a short list: what it does, and the key decisions. I must be able to explain every line.
4. **No new dependency without approval.** Ask first, and say why it is needed.
5. **UI design.** Use the `/oil-ui` skill to design all frontend UI.
6. **Responsive.** Every UI piece must work on mobile (360px), tablet (768px) and desktop (1280px+). Use Tailwind breakpoints, mobile first.
7. **Code0 log.** When I use Code0 for a task, help me record it in `docs/code0-log.md`: the task, how Code0 helped, what I checked myself, and the result.
8. **Code0 prompts.** Claude cannot run Code0. Before a Code0 task starts, tell me: "Use Code0 for this task", the agent to use and a prompt to paste. I paste the output back. Claude reviews it against this file and the design.

### Code0 capabilities

| Feature | Use |
|---|---|
| Chat agent: Code-Zero | General tasks: models, API, components. Plans first, edits only after approval. |
| Agent: Test Writer | Write tests |
| Agent: Bug Hunter | Find and fix bugs |
| Agent: Security Reviewer | Review auth, input validation, idempotency |
| Agent: PR Reviewer | Review a change before merge |
| Agent: Git Helper | Git tasks |
| Tabs: Git Tree, Functions, Tasks, Graph | Understand the code and its history |

### Planned Code0 tasks

| # | Task | Area | Agent |
|---|---|---|---|
| 1 | Item model and indexes | Database | Code-Zero |
| 2 | `POST /items/{itemId}/renewals` with ETag check | API | Code-Zero |
| 3 | `item.status.js` unit tests | Testing | Test Writer |
| 4 | Fix a real bug found during the build | Debugging | Bug Hunter |
| 5 | `ItemTable` and `ItemFilters` | Component | Code-Zero |

## Code rules

1. Keep the code simple, efficient, optimized and clean.
2. Give variables and functions descriptive names, for example `findItemsExpiringWithin`, not `getData`.
3. Write comments only where the code does not explain itself. Explain *why*, not *what*. Keep comments short and human. Do not comment every line or every file.
4. Follow the DRY principle. Put shared logic in one place (for example status rules in `utils/status.js`).
5. Use one layer for each job: routes → controllers → services → models. Controllers do not call the database directly.
6. Validate all input at the API boundary with Zod. Use `.strict()` to reject unknown fields.
7. Handle errors in one central error middleware. Use the error format in `docs/api.md`.
8. Keep secrets in `.env` only. Never commit `.env`. Keep `.env.example` up to date.
9. Use `async/await`. Do not use callbacks or `.then()` chains.
10. Run ESLint and Prettier before each commit.

## Git rules

1. Use Conventional Commits: `feat:`, `fix:`, `docs:`, `refactor:`, `test:`, `chore:`, `style:`.
   Example: `feat: add item renewal endpoint`
2. Do not add Claude, Claude Code or any AI as a contributor or co-author. Do not add `Co-Authored-By` lines or "Generated with" lines to commits or pull requests.
3. Make small commits. One logical change per commit.
4. Commit only when I ask.

## API rules

1. **Clear naming.** Use plural nouns for collections (`/items`, not `/item`). Do not use verbs in routes. An action is a new resource (`POST /items/{itemId}/renewals`, not `/items/{itemId}/renew`).
2. **Idempotency.** GET, PATCH and DELETE must be idempotent. POST routes that create data accept an `Idempotency-Key` header. Use `ETag` / `If-Match` to prevent lost updates.
3. **Versioning.** All routes start with `/api/v1`.
4. **Pagination.** Use page + limit for `/items` and `/users`. Use a cursor for `/activities` and `/notifications`. The default limit is 20 and the maximum is 100.
5. **Sorting and filtering.** Use clear query strings: `sort=-expiresAt`, `status=critical,warning`, `owner=me`. Allow only known fields. Return 400 for unknown parameters.
6. **Cross-resource references.** Nest a child under its parent, one level only (`/items/{itemId}/activities`). Do not use query strings for parent IDs (`/activities?itemId=...`).
7. **Rate limiting.** Use `express-rate-limit` with the limits in `docs/api.md`. Send `RateLimit-*` headers. Return 429 with `Retry-After`.
8. **Responses.** Success: `{ data, meta }`. Error: `{ error: { code, message, details } }`. 201 + `Location` on create. 204 on delete.

---

## Karpathy Guidelines

Source: [multica-ai/andrej-karpathy-skills](https://github.com/multica-ai/andrej-karpathy-skills) (`skills/karpathy-guidelines/SKILL.md`, MIT license).

Behavioral guidelines to reduce common LLM coding mistakes, derived from [Andrej Karpathy's observations](https://x.com/karpathy/status/2015883857489522876) on LLM coding pitfalls.

**Tradeoff:** These guidelines bias toward caution over speed. For trivial tasks, use judgment.

### 1. Think Before Coding

**Don't assume. Don't hide confusion. Surface tradeoffs.**

Before implementing:
- State your assumptions explicitly. If uncertain, ask.
- If multiple interpretations exist, present them - don't pick silently.
- If a simpler approach exists, say so. Push back when warranted.
- If something is unclear, stop. Name what's confusing. Ask.

### 2. Simplicity First

**Minimum code that solves the problem. Nothing speculative.**

- No features beyond what was asked.
- No abstractions for single-use code.
- No "flexibility" or "configurability" that wasn't requested.
- No error handling for impossible scenarios.
- If you write 200 lines and it could be 50, rewrite it.

Ask yourself: "Would a senior engineer say this is overcomplicated?" If yes, simplify.

### 3. Surgical Changes

**Touch only what you must. Clean up only your own mess.**

When editing existing code:
- Don't "improve" adjacent code, comments, or formatting.
- Don't refactor things that aren't broken.
- Match existing style, even if you'd do it differently.
- If you notice unrelated dead code, mention it - don't delete it.

When your changes create orphans:
- Remove imports/variables/functions that YOUR changes made unused.
- Don't remove pre-existing dead code unless asked.

The test: Every changed line should trace directly to the user's request.

### 4. Goal-Driven Execution

**Define success criteria. Loop until verified.**

Transform tasks into verifiable goals:
- "Add validation" → "Write tests for invalid inputs, then make them pass"
- "Fix the bug" → "Write a test that reproduces it, then make it pass"
- "Refactor X" → "Ensure tests pass before and after"

For multi-step tasks, state a brief plan:
```
1. [Step] → verify: [check]
2. [Step] → verify: [check]
3. [Step] → verify: [check]
```

Strong success criteria let you loop independently. Weak criteria ("make it work") require constant clarification.
