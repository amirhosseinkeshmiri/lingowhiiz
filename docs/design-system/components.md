# Components and Layout System

All primitives live in `src/components/ui`, accept typed React props, use semantic HTML, and remain domain-neutral. No raw palette values appear in component implementations.

## Inventory

| Primitive      | Variants / states                                                                | Accessibility                                                                             | Rendering         |
| -------------- | -------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- | ----------------- |
| Button         | primary, secondary, outline, ghost, danger; small/medium/large; disabled/loading | native button, visible focus, `aria-busy`, stable label, 44px target                      | Server-compatible |
| IconButton     | outline; disabled                                                                | required accessible label, circular 44px target                                           | Server-compatible |
| LinkButton     | button visual variants/sizes                                                     | semantic link, visible focus                                                              | Server-compatible |
| Input          | text types; invalid, required, disabled, read-only                               | visible label, description/error IDs, `aria-invalid`, autocomplete/input-mode passthrough | Server-compatible |
| Textarea       | invalid, required, disabled, read-only                                           | same field model; vertical resize                                                         | Server-compatible |
| Select         | invalid, required, disabled                                                      | native select and field model                                                             | Server-compatible |
| Checkbox       | checked, disabled                                                                | native keyboard behavior, visible text, 44px row                                          | Server-compatible |
| RadioGroup     | required, checked, disabled per group/option                                     | native fieldset/legend/radios                                                             | Server-compatible |
| FieldFrame     | required/optional, description/error                                             | generates stable IDs and associations                                                     | Server-compatible |
| Alert          | information, success, warning, error                                             | text plus marker; status/alert role                                                       | Server-compatible |
| Badge          | neutral and four statuses                                                        | status is written, never color-only                                                       | Server-compatible |
| Card           | neutral surface                                                                  | semantic section with caller-provided labelling                                           | Server-compatible |
| Divider        | neutral                                                                          | semantic horizontal rule                                                                  | Server-compatible |
| Spinner        | loading                                                                          | named status; visual spinner hidden from AT                                               | Server-compatible |
| Skeleton       | loading                                                                          | named status and stable dimensions                                                        | Server-compatible |
| EmptyState     | neutral                                                                          | heading-like strong text and explanation                                                  | Server-compatible |
| ErrorState     | error                                                                            | alert role and explanation                                                                | Server-compatible |
| Container      | responsive width                                                                 | logical inline gutters                                                                    | Server-compatible |
| Stack / Inline | spacing variants                                                                 | layout only; no semantic override                                                         | Server-compatible |
| VisuallyHidden | —                                                                                | exposes text only to assistive technology                                                 | Server-compatible |

## Responsive strategy

The system is mobile-first from 320px. The container uses a fluid logical gutter and a maximum width of 1280px. Content has a separate 720px reading-width token. Showcase validation covers 320, 360, 375, 390, 414, 768, 1024, 1280, and 1440px. A 1024px enhancement creates a two-column showcase with sticky explanatory text; primitives never depend on it.

## RTL and forms

Use logical properties (`inline`, `block`, `inset-inline`) and keep label/control/status order natural in RTL. Directional icons are deferred until an icon system exists. Apply LTR only to email, URL, code, or identifiers and isolate mixed text with `bdi`. Placeholders never replace labels. Error and description content must be associated with the control, and form-level failures use Alert.

## Layering

The documented z-index scale is base 0, sticky 10, dropdown 20, drawer 30, backdrop 40, dialog 50, and toast 60. Complex overlay components are not implemented in Phase 2.

## Showcase policy

`/design-system` is an internal, `noindex,nofollow` reference. It contains no secrets, environment details, or operational actions. It remains available temporarily if deployed; Phase 6 authorization or Phase 17 deployment policy should decide whether to protect or omit it in production.

## Public-shell components

`src/components/public` adds a linked Brand slot using the approved `public/logo.png`, optional configured AnnouncementBar, server PublicHeader shell, client Navigation, semantic Breadcrumbs, server PublicFooter, and a truthful incomplete-content PublicPage. Linked header/footer images are decorative within one explicitly named home link, so assistive technology announces the brand once. Intrinsic and CSS dimensions preserve aspect ratio and layout stability. The source's transparent padding is retained; 64 by 64 pixels is the practical minimum display box for this asset. The approved unchanged asset works on light and navy surfaces, with naturally lower contrast in its black details on navy; do not recolor, crop, or invent variants. The mobile drawer uses native buttons, a dialog role, focus containment, Escape close, focus return, inert background, body scroll locking, safe-area padding, RTL entrance, and reduced motion.

## Phase 11.5 usage clarifications

- Links styled as actions use `LinkButton` or the complete `ui-button` class set; legacy route-local action classes are unsupported.
- Actions on dark surfaces declare their semantic foreground and dark-surface focus ring explicitly so global anchor styles cannot reduce contrast.
- System error and not-found views use shared medium actions, responsive wrapping, and one clear primary recovery path.
- Retryable domain errors stay inside their task context and do not replace usable form, progress, or navigation state.
- Status chips use paired semantic foreground/background colors, visible text, and a boundary. Raw status colors and undefined aliases are prohibited.
- A locally selected placement answer is not described as saved until the server confirms it. Failed saves expose one assertive alert and a retry action while retaining the selected radio state.

## Learner-account composition

Phase 12 composes existing buttons, inputs, alerts, badges, empty/error states, and skeletons into a private learner shell. On mobile, account links form a labelled horizontally scrollable tab row with 44px targets and `aria-current`; from 1024px the same semantic list becomes a restrained sidebar. Private histories use responsive list cards instead of data tables, text accompanies every status, and mixed phone/level content is directionally isolated. This is a route-level composition pattern, not a new domain-neutral primitive.

## Content composition

Phase 13 composes existing container, breadcrumb, button, input, textarea, select, status-chip, card, empty-state, pagination, loading, and error patterns. Article typography uses a 54rem maximum reading measure and logical RTL spacing. Category and pagination links retain 44px targets. FAQ disclosure uses native `details`/`summary`, visible focus, and no animation dependency. Testimonials use semantic quotation markup without decorative ratings, carousel controls, or invented identity fields. These are domain compositions rather than new global primitives.
