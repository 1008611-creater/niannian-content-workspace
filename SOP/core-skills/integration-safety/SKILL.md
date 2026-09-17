---
name: integration-safety
description: This skill should be used for API, MCP, webhook, authentication, credential, permission, external-action, audit-log, and safe automation workflows.
agent_created: true
---

# Integration safety

## Apply this skill when

- adding or changing an API, MCP server, webhook, or provider;
- handling credentials, tokens, permissions, or authentication;
- automating an external action or third-party submission;
- designing audit logs, retries, idempotency, or rollback.

## Execute in this order

1. Identify the official provider contract and exact supported fields.
2. Separate configuration, secret material, runtime permissions, and user-visible output.
3. Use least privilege and keep credentials out of source, logs, screenshots, and issue text.
4. Add timeout, retry limit, idempotency key, failure classification, and stop behavior.
5. Test with a harmless read-only request before any write or external submission.
6. Record request target, response status, correlation identifier, and audit evidence without secrets.
7. Require explicit approval for login, publishing, deletion, payment, permission changes, and irreversible writes.

## Acceptance

An integration passes only when the documented contract works in a read-only probe, failure is visible and bounded, credentials are protected, repeated requests are safe, and rollback or revocation is documented.
