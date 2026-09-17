---
name: image-generation-routing
description: This skill should be used for text-to-image, image-to-image, visual model selection, provider routing, style consistency, and image output verification.
agent_created: true
---

# Image generation routing

## Apply this skill when

- generating or editing an image;
- choosing a visual model or provider;
- routing around a provider capability, quota, or network failure;
- preserving character, brand, or style consistency;
- validating an image artifact before downstream video use.

## Execute in this order

1. Classify the request as text-to-image, image-to-image, edit, upscale, or analysis.
2. Check whether the selected model accepts images and whether the provider is healthy.
3. Select one primary route and one documented fallback; do not fan out blindly.
4. Freeze the subject, composition, style, aspect ratio, and negative constraints before generation.
5. Generate a small proof when the workflow is new or expensive.
6. Inspect the actual output for identity, anatomy, text, composition, resolution, and file integrity.
7. Present the output and verification evidence; record provider, model, prompt version, and failure reason.

## Acceptance

An image passes only when it satisfies the requested subject and composition, has the required dimensions and file type, is usable by the next pipeline stage, and is traceable to a prompt and model version. Never claim success from a job submission alone.
