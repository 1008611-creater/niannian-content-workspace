---
name: prompt-asset-ops
description: This skill should be used for prompt distillation, prompt evaluation, deduplication, tagging, retrieval, versioning, and reusable prompt asset management.
agent_created: true
---

# Prompt asset operations

## Apply this skill when

- distilling a long prompt into a reusable prompt asset;
- comparing prompt versions or evaluating output quality;
- deduplicating, tagging, classifying, or retrieving prompts;
- converting one-off successful work into a repeatable method;
- writing prompt assets into a shared store.

## Execute in this order

1. Preserve the original prompt and record its source, task, model, provider, and date.
2. Identify the stable objective, required inputs, constraints, variables, and expected output.
3. Remove repetition, vague claims, stale assumptions, and provider-specific noise that is not required.
4. Produce a distilled candidate with explicit inputs, steps, acceptance criteria, failure handling, and examples.
5. Compare the candidate against the original on completeness, repeatability, clarity, and cost.
6. Search for near-duplicates before creating a new asset; merge only when the behavior and acceptance criteria are equivalent.
7. Show before/after samples, quality judgment, deduplication decision, version, and storage location.
8. Use dry-run for batch changes; require approval before destructive database writes or external publishing.

## Acceptance

A prompt asset passes only when another agent can use it without the original conversation, the expected output is testable, quality is better or equal to the source, and the original remains recoverable.
