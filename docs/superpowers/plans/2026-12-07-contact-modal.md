# Contact Modal UI Implementation Plan

> **For agentic workers:** Execute inline in the current workspace.

**Goal:** Rework the contact modal to follow the supplied two-panel reference in the website's dark palette and typography.

**Architecture:** Keep the existing modal interaction logic. Update the modal markup for a contact-information sidebar and a form panel, then style the two-column desktop layout and mobile stack.

**Tech Stack:** HTML, CSS, vanilla JavaScript (no behavior changes).

**Spec:** `docs/superpowers/specs/2026-12-07-contact-modal-design.md`

## Global Constraints

- Preserve existing form fields, submission behavior, close controls, accessibility behavior, and mobile stacking.
- Use existing palette, type, border, and radius tokens.
- Keep the form flow intact while arranging the existing company address, contact email, and social links in the information panel.
- Auto-grow the message textarea so its underline stays below entered lines.

## Review Focus

- Modal remains readable and scrollable on short viewports.
- Message field grows as text wraps or new lines are entered.
- Form controls keep visible focus states and remain usable.
- Existing modal open and close transitions remain unchanged.
- Mobile panel fits within the viewport with its current compact padding.
- No changes to unrelated page styles.

---

### Task 1: Refine contact modal visual styling

**Files:**
- Modify: `index.html`
- Modify: `styles.css`
- Modify: `styles-mobile.css`

**Interfaces:**
- Consumes: Existing `.contact-*` elements and CSS tokens.
- Produces: A two-column desktop panel with contact details on the left and form on the right, stacked on mobile.

- [ ] Place “Let’s advance research together” at the top of the contact sidebar, address/email in its vertical middle, and social links at its bottom; keep the existing form controls and submission hooks in the main panel.
- [ ] Style the desktop two-column panel and mobile stack with the site's palette and typography.
- [ ] Run `git diff --check` and inspect the resulting diff for scope.
