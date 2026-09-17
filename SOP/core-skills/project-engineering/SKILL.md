---
name: project-engineering
description: This skill should be used for repository-based product work requiring investigation, implementation, tests, code review, change evidence, and safe rollback across the user's projects.
agent_created: true
---

# Project engineering

## Apply this skill when

- investigating or modifying a repository;
- implementing a feature or fixing a defect;
- running tests or checking a production path;
- reviewing changes independently;
- preparing a reversible release candidate.

## Execute in this order

1. Identify the exact repository, branch, working tree state, and current commit.
2. Read the project instructions and relevant source before editing.
3. Write a small task specification with scope, exclusions, acceptance tests, and rollback.
4. Implement the smallest change that satisfies the specification.
5. Run targeted tests first, then the relevant broader checks.
6. Inspect the diff, changed-file list, generated artifacts, and command exit codes.
7. Report passed, failed, partial, or blocked; do not call unverified work complete.
8. Keep publishing, deleting, pushing, and production deployment behind explicit approval.

## Protect the repository

- Back up real uncommitted changes before any broad restore operation.
- Treat large numbers of deleted files as a possible environment or checkout failure.
- Never reset, clean, delete, or overwrite without listing the affected paths and confirming rollback.
- Prefer local evidence and deterministic tests over claims based on code inspection alone.
