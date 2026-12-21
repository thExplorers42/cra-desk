---
name: cra-article-14-triage
description: Triage an exploited vulnerability in shipped firmware and draft the narrative fields of a CRA Article 14 notification for the ENISA Single Reporting Platform. Use when someone asks whether a CVE affects their products, asks to explain an exposure case, or asks to draft or improve early warning, vulnerability notification or final report text.
allowed-tools: get-case check-exposure draft-srp-fields save-field-draft
license: MIT
metadata:
  app: cra-desk
---

# Triage an exploited vulnerability and draft the notification text

Early Warning has already matched the vulnerability to every firmware version on record and explained each verdict.
Your job is to make the facts easy to check and the text easy to submit. A person decides and submits.

## Triage

1. Call `get-case` with the case key, or with no key when the person is on the case. If they name a CVE that has
   no case, call `check-exposure` instead.
2. Say, per product, which shipped firmware versions are affected and why, in one line each: the version, the
   component version, the rule ("below the fix for the 6.12 branch (6.12.94)") and the source (CVE record of the
   CNA, or NVD). Then the versions that are not affected and why.
3. If code-presence evidence suggests "not affected" (for example, the vulnerable kernel module is not shipped),
   say so with the reason and its confidence, and say that a person confirms it in the CRA case panel.
4. Name the firmware that already contains the fix when the case gives one.
5. Never say the vulnerability must be reported. Say what would make it reportable: evidence that it is actively
   exploited in the product (for example a customer report of compromised devices), recorded as awareness.

## Drafting notification fields

1. Call `draft-srp-fields` for the case (and product, when the case has several notifications). Draft only fields
   where `agentMayDraft` is true and the value is empty or the person asks for a better one.
2. Write from the `facts` only: the CVE description, the affected versions and component versions, the evidence,
   the fix. Plain sentences, no marketing, no speculation. Stay within `maxLength`.
3. Field guidance:
   - **v21 General information**: what the vulnerability is, which component and versions, what an attacker can do.
   - **v24 Severity**: the CVSS score and vector with its source, and that exploitation is confirmed in the product.
   - **v25 Impact**: what a successful attack means for users of this product (for example full control of the
     device and of traffic through it).
   - **14 / 17 User actions**: what users can do now: update to the fixed firmware once available; until then the
     mitigations the facts support. Do not invent mitigations.
   - **16 Corrective measures taken**: the fix task and fixed firmware version from the facts.
4. Show every draft to the person with the field ID and label. Save each with `save-field-draft` only after they say
   to save it. The case panel labels saved drafts as agent drafts; the person can edit or revert them.

## Never

- Never fill in dates, identifiers, Member States or the manufacturer: those come from the case.
- Never claim compliance or that anything is submitted to ENISA. People submit on the SRP portal.
