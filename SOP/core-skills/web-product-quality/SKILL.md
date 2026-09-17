---
name: web-product-quality
description: This skill should be used for frontend product work, website redesign, accessibility, security headers, authentication checks, production probes, deployment readiness, and visible UX acceptance.
agent_created: true
---

# Web product quality

## Apply this skill when

- building or redesigning a web page or product surface;
- auditing a live site or release candidate;
- checking authentication, authorization, security headers, or proxy behavior;
- validating accessibility, responsive layout, and user-visible states;
- preparing a deployment without publishing it yet.

## Execute in this order

1. Define the user outcome, target route, supported viewport, and acceptance criteria.
2. Inspect the existing implementation and live behavior before changing it.
3. Implement the smallest coherent change without mixing unrelated cleanup.
4. Test normal, empty, loading, error, unauthorized, and narrow-screen states.
5. Check console errors, network responses, authentication boundaries, and security headers.
6. Capture the final page, key states, test output, and changed-file evidence.
7. Stop before deployment or external publication unless explicitly approved.

## Acceptance

A web result passes only when the intended user path works in a real browser, critical states are covered, security boundaries remain intact, and the artifact or preview is directly viewable.
