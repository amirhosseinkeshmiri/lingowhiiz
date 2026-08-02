# Official Color System

## Sources and derivation

The owner supplied two authoritative brand colors in Phase 3: primary navy `#0f2a45` and secondary yellow-orange `#feb30c`. They supersede the Phase 2 provisional palette; Image 1 is no longer required to define color identity.

The primary scale preserves navy: 50 `#edf3f8`, 100 `#dbe7f1`, 300 `#9ab2c8`, 700 `#183b5c`, 800/source `#0f2a45`, 900 `#0b2239`, 950 `#081a2d`. The secondary scale is 50 `#fff9e8`, 100 `#fff0bf`, 300 `#ffd66b`, 500/source `#feb30c`, 600 `#e9a000`, 700 `#cc8800`, 900 `#704900`.

Neutrals carry a slight navy influence without reading as blue: page `#f7f9fb`, alternate/muted `#eef2f6`, border `#e3e9ef`, strong border `#8293a3`, secondary text `#33485d`, tertiary text `#52677a`, and primary text `#102235`. Success, warning, error, and information remain familiar accessible hues harmonious with the brand rather than forced brand derivatives.

Primitive tokens map to semantic tokens in `src/styles/tokens.css`; reusable components consume semantic names only. Navy is the primary action/footer surface. Yellow is a secondary action/accent and always uses a dark navy foreground.

## Measured combinations

WCAG relative luminance was calculated from final sRGB values. Normal text targets 4.5:1; focus indicators and interactive boundaries target 3:1.

| Usage                    | Foreground            | Background             |           Ratio | Result        |
| ------------------------ | --------------------- | ---------------------- | --------------: | ------------- |
| Body text                | `#102235`             | `#f7f9fb`              |         15.28:1 | Pass AAA      |
| Primary text on surface  | `#102235`             | `#ffffff`              |         16.13:1 | Pass AAA      |
| Secondary text           | `#33485d`             | `#ffffff`              |          9.43:1 | Pass AAA      |
| Muted text               | `#52677a`             | `#ffffff`              |          5.87:1 | Pass AA       |
| Navigation / active      | `#33485d` / `#0f2a45` | `#ffffff`              |  9.43 / 14.61:1 | Pass AAA      |
| Primary / hover button   | `#ffffff`             | `#0f2a45` / `#0b2239`  | 14.61 / 16.13:1 | Pass AAA      |
| Secondary / hover button | `#081a2d`             | `#feb30c` / `#e9a000`  |   9.76 / 7.94:1 | Pass AAA      |
| Announcement             | `#081a2d`             | `#feb30c`              |          9.76:1 | Pass AAA      |
| Footer text / links      | `#dbe7f1` / `#ffffff` | `#0f2a45`              | 11.63 / 14.61:1 | Pass AAA      |
| Focus on light / dark    | `#0f2a45` / `#feb30c` | `#ffffff` / `#0f2a45`  |  14.61 / 8.12:1 | Pass non-text |
| Input boundary           | `#8293a3`             | `#ffffff`              |          3.16:1 | Pass non-text |
| Breadcrumb / disabled    | `#52677a`             | `#f7f9fb` / `#e3e9ef`  |   5.56 / 4.80:1 | Pass AA       |
| Error / success          | `#991b1b` / `#166534` | paired subtle surfaces |   7.60 / 6.81:1 | Pass AA       |
| Warning / information    | `#78350f` / `#1e40af` | paired subtle surfaces |   8.75 / 8.01:1 | Pass AAA      |

## Restrictions

Never use white text on `#feb30c`; the ratio is insufficient. Never use secondary pale surfaces as text, rely on yellow alone for active/status meaning, or place the light border around an interactive control. Footer focus uses yellow, while light-surface focus uses navy. Status foreground/background pairs are inseparable. Raw colors remain prohibited outside the centralized token file.
