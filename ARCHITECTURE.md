# Takumi Architecture

Takumi is an engineering craftsmanship layer around coding harnesses. Pi is a host, not Takumi's identity.

## Boundaries

- `core/` owns harness-neutral domain types and the Takumi facade.
- `coaching/` chooses interventions; it does not read files, invoke models, or know Pi APIs.
- `learning/` owns Engineering Profile inference and updates.
- `reflection/` produces short, conversational debrief prompts.
- `storage/` is replaceable local persistence.
- `adapters/` translate harness protocols and contain no learning policy.
- `pi-extension/` is a Pi host integration only; it delegates decisions to the harness-neutral core.
- `cli/` launches and diagnoses Takumi, but does not become a second coding harness.

## Request flow

```text
Developer → Pi input → Takumi coaching decision → developer checkpoint
          → Pi agent → observable engineering decisions → reflection/profile signal
```

The primary artifact is a better engineering decision. Working code is a consequence, not the optimization target.

## Change rules

Before adding a feature, identify its domain boundary, the developer capability it strengthens, and the smallest observable signal that proves it helped. Prefer an interface and a narrow plugin point over a harness-specific branch.
