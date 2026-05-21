# Incident Triage Runbook

Use this process when production issues are reported.

## Severity levels

- `SEV-1` Critical safety/data-loss/blocked core communication flow.
- `SEV-2` Major feature broken with workaround unavailable.
- `SEV-3` Non-critical defect with reasonable workaround.
- `SEV-4` Cosmetic or low-impact issue.

## Response targets

- `SEV-1`: acknowledge in 15 minutes, mitigation in 2 hours.
- `SEV-2`: acknowledge in 1 hour, mitigation in 1 business day.
- `SEV-3`: acknowledge in 1 business day, schedule in current sprint.
- `SEV-4`: batch with quality backlog.

## Triage workflow

1. Capture report: symptom, screen, account type, environment, reproduction steps.
2. Check Sentry/logs for matching errors and timestamps.
3. Attempt reproduction in development build.
4. Classify severity and assign owner.
5. Define mitigation:
   - rollback/feature flag
   - hotfix
   - queued fix
6. Post status update with ETA.
7. Verify fix with the original reproduction steps.
8. Add regression test/checklist item to prevent recurrence.

## Ownership

- Incident commander: current on-call maintainer.
- Fix owner: engineer touching affected domain.
- Verification owner: reviewer who did not author the fix.

## Required incident note template

- Title
- Severity
- Impacted users
- Detection time
- Root cause
- Mitigation
- Permanent fix
- Follow-up prevention tasks
