# Accessible flows across devices

**Pattern guide** · Start with a complete task. Record supported browsers, devices,
assistive technology, language, input method and the project's conformance target.
Use [WCAG 2.2](https://www.w3.org/TR/WCAG22/) for exact criteria and exceptions.

## Start with the existing form behaviour

Test [draft tracking and autofill](../design/ux-patterns.md#unsaved-changes-tracking-and-the-autofill-problem)
and [save semantics](../design/ux-patterns.md#saving-form-edits-hold-row-actions-apply).
Test immediate input during loading, paste, autofill and editing then reverting.
With a keyboard, edit a line, move to the header and then discard. Verify neither
changed on reload. Repeat with a rejected save and check that both edits remain.

## The dialog closes and its focus target disappears

**Constructed fixture.** Tab to Delete on row B in a list of A, B and C.
Confirm in a modal. The successful mutation removes B, including the button
the dialog planned to refocus. A screenshot looks right even if focus lands
on the document body and the next Tab starts over in the site header.

On cancellation, restore focus to B's trigger. On success, wait for the list
update and move focus to a predictable control in C. Try deleting the last
row and the only row too. Use the previous row or a persistent Add button
as appropriate. Assert the focused element by row identity, then press Tab
and verify the next control. Check the announcement with a screen reader.

## Example · correcting a rejected submission

1. Keep entered values. Connect each error to the input and give the error summary
   a descriptive heading with links to affected controls.
2. On submit, move focus to a useful recovery point. Announce asynchronous changes
   without moving focus on every keystroke. Avoid duplicate speech.
3. Correct a field using only the keyboard. Confirm the error clears, remaining
   errors are discoverable and the next submission produces a single result.
4. Repeat with a screen reader. Listen for name, role, current value, required state,
   error and success. Check the reading order against the visual order.

| Stress | Inspect | Failure worth recording |
|---|---|---|
| Tab, Shift+Tab, Enter, Escape | Visible focus and return after dismissal | Focus lands behind a modal or sticky footer |
| Narrow viewport and text enlargement | Reflow, meaningful sequence, full labels | Action hidden by virtual keyboard |
| Forced colours and reduced motion | State cues, focus, transition alternatives | Colour alone conveys stock or validation |
| Touch and pointer | Reachable targets and alternatives to dragging | Hover is the only way to expose a command |
| Slow connection and back navigation | Announcements, preserved state | Skeleton replaces focused content |
| Long translations and RTL | Wrapping, reading order, currency and signs | Truncation changes the decision |

Start with native controls. A custom widget must reproduce its keyboard and focus
behaviour. Compare the accessibility tree when a label looks right but sounds wrong.
Run automated checks on changed states and manually finish the task in the supported
browser engines. Include at least one real target device for hardware-dependent input.
Record untested combinations. A passing scan alone cannot establish conformance.

See [use cases](../design/use-cases.md) and [test selection](../testing/strategy.md).
