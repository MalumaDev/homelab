# Frontend

Status: Draft, 2026-10-02, to be discussed with the owner. Task: task-11.

How the browser client is written. No technology is chosen here: the stack is a decision for G3
(AGENTS.md §5, §11.2), and this guide names it once it is accepted.

## 1. Rules already set

- **Multilingual from the first screen** (CON-007). No user-facing text is written in the code:
  every label, message and error goes through the translation layer, in every language the
  product ships (OQ-008). A missing translation fails the checks.
- **Small screens, not one large component** (KP-002). A screen is composed of parts that each do
  one thing and can be tested alone.
- **Works offline for editing** (CON-003). What the client does when the connection drops and
  comes back is designed with the screens, not added later.
- **Shows only what the user may do** (CON-005). A user who can read but not edit a document sees
  no edit controls; the server still checks every request.

## 2. To discuss

1. Stack and component system (a decision at G3).
2. Visual design: whether the legacy design brief (`legacy:mockup/DESIGN.md`) is reused.
3. Accessibility: which level is the target.
4. Tests: unit, component and end-to-end; what each covers.
5. Offline: what is stored in the browser, and how conflicts are shown to the user.
6. Supported browsers and screen sizes.
7. Performance targets.
