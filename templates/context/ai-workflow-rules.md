# AI Workflow Rules

## Approach

  Build this project incrementally using a spec driven workflow. Context files define what to build, how to build it, and what the current state of progress is. Always implement against these specs. Do not infer or invent behavior from scratch.

## Scoping Rules

- Work on one feature unit at a time
- Prefer small, verifiable increments over large
  speculative changes
- Do not combine unrelated system boundaries in a
  single implementation step

## When to Split Work

Split an implementation step if it combines:

- UI changes and background task changes.
- Real time canvas state and database persistence.
- Multiple unrelated API rounds.
- Behavior that is not clearly defined in the context files.

If a change cannot be verified end to end quickly,
the scope is too broad — split it.

## Handling Missing Requirements

- Do not invent product behavior not defined in the
  context files
- If a requirement is ambiguous, resolve it in the
  relevant context file before implementing
- If a requirement is missing, add it as an open question
  in `progress-tracker.md` before continuing

## Protected Files

Do not modify the following unless explicitly instructed:

- This includes the components/ui/* (shadcn/ui components)
- third-party library internals

These should remain default and reusable. Project specific styling, layout changes, and feature logic must be implemented in app level components instead of modifying foundation components. Only modify these files when a task explicitly requires it.

## Keeping Docs in Sync

Update the relevant context file whenever implementation
changes:

- System architecture or boundaries
- Storage model decisions
- Code conventions or standards
- Feature scope

## Before Moving to the Next Unit

1. The current unit works end to end within its defined scope
2. No invariant defined in `architecture.md` was violated
3. `progress-tracker.md` reflects the completed work
4. `npm run build` passes
5. done the feature ? prove it. Run the app. Click every button you touch. Test it like a customer, not an AI. Show me the output, not your summary of it. If a test fails, don't delete it. Investigate the failure deeply, find the best possible solution, and fix the root cause in the code rather than changing correct implementation behavior; you may correct the test only when its expectation no longer matches the specification. And if any problem arises, you should consult me first, and I will give you the green light to execute it. You don't get to grade your own homework. Don't write it should work. Make it work. Try it offline. Try it empty. Try to break it. If testing uncovers a defect, report it accurately as a defect instead of calling it a feature, even if the bug was my idea. If you skip something, say so. Now you're done.