# Mobile workflows that survive interruption

**Pattern guide** · Select behaviour per action. A device can support offline reading
and drafting while requiring a live decision to spend money or grant access.

| Action | Device behaviour | Reconnection rule |
|---|---|---|
| Browse a catalogue | Cached view with freshness | Refresh and show unavailable items |
| Edit a note | Preserve a draft and base version | Merge independent fields or show conflict |
| Record an inspection | Durable local operation with stable ID | Replay once logically, retain acknowledgement |
| Reserve scarce stock | Pending request only if permitted | Server decides availability |
| Approve a payment | Require current trusted confirmation | Reconcile an interrupted attempt before retrying |

## Example · field inspection

Persist the operation ID, account, tenant, object version and attachment references
together. Distinguish saved locally, syncing, confirmed, conflicted and rejected.
After interruption resume from durable acknowledgement. Do not mark a record complete
while an essential attachment is missing.

If the inspector loses access, stop replay and apply the project's local retention and
revocation policy. Never upload a previous account's queue as the next user. Avoid
device-clock ordering for contested updates. Show both versions when a human decision
is required.

## A late acknowledgement erases a newer offline edit

**Constructed fixture.** Queue note 5 with text `red` under operation A.
The server commits A as version 8. Delay the response and edit the same note
to `blue` under operation B. Deliver A's response. Deleting pending work by
note ID clears both operations. The screen can still show blue until restart.

Acknowledge A by operation ID and preserve B's payload. If B explicitly builds
on A, record version 8 as its base after A succeeds. Restart before sending B.
Require blue to survive with one pending operation. Deliver A's response again,
then sync B. An intervening server edit to version 9 must trigger conflict
handling instead of silently adopting 9 as B's base.

## Choosing a client

Prefer a responsive web flow when links and installation-free access dominate. Evaluate
React Native or Flutter when shared interaction code matters and required plugins work
on both target platforms. Choose native integrations when background work, hardware,
accessibility or platform-specific controls demand them. Prototype the hardest device
capability first on real hardware.

For [Expo updates](https://docs.expo.dev/eas-update/runtime-versions/), identify
the native runtime in each installed build. New native code requires a new binary.
If native compatibility changes, distinguish the runtime versions and verify that
an old installation cannot receive an incompatible update. Test a rollback with
pending operations written by the newer client.

Test process death before and after acknowledgement, duplicate delivery, denied camera
access, expired credentials, insufficient storage, slow reconnect and a schema upgrade
with pending work. Include large text and the on-screen keyboard.

See [Android offline-first guidance](https://developer.android.com/topic/architecture/data-layer/offline-first), [Expo](../platform/expo/README.md)
and [accessible flows](../frontend/accessibility.md).
