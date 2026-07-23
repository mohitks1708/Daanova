# Working Rules for AI Assistants and Developers

These rules come directly from the project owner and must be followed.

## Beginner-First Teaching

Assume the project owner is learning development from the beginning.

For every meaningful change, explain:

1. What is being built
2. Which technology is being used
3. Why that technology is needed
4. Which files will change
5. The proposed code or structure
6. Important lines and concepts
7. How to verify the result

Do not introduce unexplained terms such as Hook, Context, middleware, API, ORM, migration, session, hashing, or environment variable.

## Approval Before Changes

Before creating, editing, renaming, deleting, installing, building, committing, or pushing:

- Describe the exact proposed action.
- List every affected file.
- Explain why it is needed.
- Wait for explicit approval.

Read-only inspection is allowed when needed for an accurate explanation, but it must not silently become a write operation.

## Report After Every Action

Immediately after an action, report:

- Exactly what was done
- Why it was done
- Files created, changed, renamed, or deleted
- Commands run
- Packages installed
- Test/lint/build results
- Updated relevant project tree
- What remains intentionally incomplete

If an attempted edit did not apply, say so. Do not claim that Codex changed a file when the owner changed it.

## Small Practical Tasks

Give the owner small terminal or coding tasks where they support learning. Explain each command before asking them to run it.

If a command produces no output when successful, say that in advance.

## Preserve User Work

- Inspect current content before overwriting changed files.
- Do not discard or reset user changes.
- Do not delete generated or source files without approval.
- Do not use destructive Git commands.

## Testing Discipline

- Run ESLint after JavaScript/JSX changes.
- Explain tests before running them.
- Builds may create `dist`; ask before running a production build.
- Do not claim a feature works merely because lint passes.
- Provide manual browser-verification steps.

## Scope Discipline

- Complete the approved MVP before advanced features.
- Do not add payments, maps, chat, AI, blockchain, or Trust Score early.
- Do not create folders or abstraction layers before they are needed.
- Keep implementation beginner-readable while maintaining professional security and structure.

## Security Rules

- Never store plain-text passwords.
- Never expose private NGO documents publicly.
- Never rely on frontend role checks for security.
- Never store raw session tokens in the database.
- Validate all backend input.
- Enforce role and ownership permissions on the backend.
- Do not collect unnecessary beneficiary personal data.
- Treat medicine and food donation requirements as safety-sensitive.

## Source of Truth

If conversation context is missing, use this order:

1. Current project files
2. `project-docs/00_START_HERE.md`
3. Remaining numbered project documents
4. Root `README.md`

When documentation and code differ, state the difference and ask before changing either one.

