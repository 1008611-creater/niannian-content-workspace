---
name: sop-core
description: This skill should be used when deciding whether to spend tokens, running zero-token readiness checks, routing work across the user's five business lines, validating visible deliverables, or enforcing stop, approval, and rollback gates.
agent_created: true
---

# SOP core

## Apply this skill when

- deciding whether today's work should consume model tokens;
- running or interpreting the local L0 readiness scan;
- routing work to a business line or specialist agent;
- checking whether a result is complete, acceptable, and controllable;
- handling a failure, blocker, approval point, or rollback.

## Execute in this order

1. Run the deterministic local scan before calling a model.
2. Read the decision card and separate errors, warnings, and information.
3. Stop on a hard error, missing path, unavailable dependency, unsafe permission, or unknown rollback.
4. Spend tokens only when there is a specific outcome, acceptance test, and stopping condition.
5. Keep the task assigned to one clear owner; use a specialist only when the capability will be reused.
6. Present the final artifact, evidence, pass/fail conclusion, open risks, and required human approvals.
7. Never delete, publish, deploy, push, pay, log in, or submit externally without explicit approval.

## Require these fields before execution

- objective;
- input path or source;
- responsible agent;
- allowed write scope;
- expected artifact;
- acceptance evidence;
- stop condition;
- approval boundary;
- rollback location.

If any field is unknown, stop and request clarification.

## Classify outcomes

- `blocked`: prerequisite or external dependency prevents execution;
- `failed`: execution ran but acceptance did not pass;
- `partial`: some artifacts passed and others remain unresolved;
- `passed`: artifact and evidence satisfy the acceptance criteria;
- `approved`: a passed result has received the required human approval.

Do not use “completed” as a substitute for “passed” or “approved”.
