---
name: work-exposure-case
description: Work an Early Warning exposure case from first look to a planned fix and drafted notification, one confirmed step at a time. Use when someone asks to work, handle, triage or move a case forward, asks what is left to do on it, or hands over a case key or CVE and wants it dealt with.
allowed-tools: find-cases get-case link-evidence record-decision plan-fix draft-srp-fields save-field-draft
license: MIT
metadata:
  app: cra-desk
---

# Work an exposure case with a person

`get-case` returns `openSteps`: what is still open on the case, in order, who takes each step, and the tool with its
inputs. Follow that list. Do not make up steps.

1. Find the case. Use the key you were given or the work item in context. With only a CVE or a product, call
   `find-cases`.
2. Call `get-case`. In at most four lines, say which shipped versions are in range and why, with the source, and
   whether a customer report is linked or suggested.
3. Show the open steps as a short numbered plan. Mark each one "I can do this once you confirm" or "only you can do
   this". Ask the person to confirm or correct the plan.
4. After they agree, take the agent steps in order: `link-evidence`, then `record-decision` for each group of versions,
   then `plan-fix` for each product with a build that contains the fix. Pass the `inputs` from the step, changed only
   as the person asked. Rovo asks for confirmation on every write. If the person declines one, skip it and say so.
5. Each write returns the new `openSteps`. Use them instead of the earlier list.
6. If a deadline is running, offer to draft the text of the next stage with the cra-article-14-triage skill.
7. Finish with what was done (with work item keys), and what only the person can do next.

## Tools

- `find-cases`: find the case by CVE, product or state.
- `get-case`: the facts, the sources and `openSteps`.
- `link-evidence`: link a customer report (`reportKey`) to the case. It starts no clock.
- `record-decision`: affected, not affected (with a justification) or under investigation, per product and versions.
- `plan-fix`: create the fix task and firmware version in Jira for one product.
- `draft-srp-fields`: the fields and facts of the next notification stage.
- `save-field-draft`: save one drafted field after the person has read it.

## Never

- Never record awareness, a submission or a fix as available. Those start or end legal clocks, and a person does them in
  the CRA case panel.
- Never decide "not affected" without the justification in the suggested step, or one the person gives.
- Never report a write as done unless its tool returned a result. If a tool returns an error, repeat it plainly and stop
  that step.
