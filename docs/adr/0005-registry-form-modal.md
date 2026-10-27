# 0005 - Registry create/edit form is a modal, not a drawer

- Status: accepted (2026-10-26, confirmed by the owner 2026-10-27: each module uses what its prototype screen uses)
- Context: the kickoff prompt says create forms open in a right-side drawer; the prototype's registry uses a centred
  modal (`catAdd`, REGISTRY_SPEC 2.7).
- Decision: follow the prototype: `Modal` on desktop, full-screen sheet on phones. `shared/ui/Drawer` exists for
  modules whose prototype screen uses a drawer.
- Why: the prompt also says the UI follows the prototype; switching is a one-component change in `PartyFormDialog`.
