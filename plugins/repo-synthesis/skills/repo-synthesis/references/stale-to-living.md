# Stale-to-Living sub-skill

Use this workflow when a repository fits the objective but appears stale, archived, abandoned, or tied to an outdated stack.

## Inputs

- The stale repository URL and accessible revision.
- The target goal, constraints, required capabilities, and compatibility requirements.
- A maintenance policy such as "release in the last 12 months" or an explicit exception.
- Whether the run is research-only, planning, or authorized implementation.

## Procedure

1. **Baseline the original.** Record the revision, license, architecture, capabilities, dependencies, open limitations, tests, release and commit history, issue/PR state, and the exact reason it fits the goal.
2. **Find living forks.** Follow the original's fork network, default branches, release tags, commit activity, issue/PR responses, CI health, dependency updates, and documented divergence. A fork is `maintained` only when recent activity is sustained across more than one signal and the diff contains relevant changes. A burst of cosmetic commits, a mirror, or a single release does not qualify.
3. **Trace lineage.** Compare the fork with its upstream and record what it adds, removes, fixes, and inherits. Check whether the fork's license, security posture, API, and dependency changes remain compatible.
4. **Search outside the fork graph.** Search official standards, current releases, comparable repositories, specialist components, and newer architectures that achieve the same goal without inheriting the stale design.
5. **Score evidence, not popularity.** For each candidate capture current revision, release date, meaningful change evidence, capability coverage, source-inspected locations, tests, dependency freshness, security, license, compatibility, migration cost, and unknowns. Treat stars and recent activity as discovery signals only.
6. **Compare deltas head-to-head.** For every required capability, identify whether the candidate retains the original, fixes it, adds a useful feature, regresses it, or leaves it unknown. Prefer an independent newer design when it has stronger evidence and lower migration risk than a maintained fork.
7. **Select a path.** Classify each candidate as `adopt-fork`, `adapt-fork`, `adopt-independent`, `combine`, `retain-original`, `experiment`, or `reject`. Preserve rejected candidates and the reason.
8. **Plan validation.** Define a minimal compatibility test and, for uncertain improvements, a bounded baseline-versus-candidate experiment before implementation. Do not mutate the target during discovery or planning.

## Maintained-fork gate

Elevate a fork only if all are true:

- upstream relationship is verified
- activity is recent enough for the stated maintenance policy
- at least one relevant functional delta is source-verified
- tests or CI provide some evidence of the delta
- license and dependency changes are acceptable
- the fork improves target fit relative to the original or offers a lower-risk migration

If any gate is unknown, label it `experiment` or `watch`. A repository can be alive and still be the wrong choice.

## Output

Return a short recommendation, then an original/fork/independent comparison, lineage and delta map, evidence gaps, compatibility and migration impact, rejected alternatives, and validation plan. State explicitly when no maintained fork is better than an independent alternative.
