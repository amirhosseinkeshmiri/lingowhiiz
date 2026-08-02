# Color System

## Image 1 status

Image 1 is missing. Searches of `references/`, `assets/`, `public/`, repository files, and the Phase 2 attachment found no image, logo, palette, screenshot, font, or design export. There are no ambiguous candidates and no source colors to extract. The implemented palette is **provisional**, neutral, and isolated in `src/styles/tokens.css`; it is not the Lingowhiz brand palette.

When Image 1 arrives, record its exact path and extraction method, retain the source colors, calculate dominant/supporting/neutral candidates, normalize them for accessibility, and replace primitive tokens only. Component selectors must not require refactoring.

## Architecture

Primitive reference colors are private implementation values. Semantic tokens express purpose (`--color-primary`, `--color-error`, `--color-text-secondary`) and are the only colors reusable components consume. Component-level tokens are intentionally absent because current primitives do not require them. Hover, active, focus, selected/native checked, disabled, and invalid states have semantic assignments.

## Measured provisional combinations

Ratios were calculated from final sRGB hex values using WCAG relative luminance. Text targets 4.5:1; large text and non-text UI boundaries target 3:1.

| Usage               | Foreground | Background |   Ratio | Result / restriction                             |
| ------------------- | ---------- | ---------- | ------: | ------------------------------------------------ |
| Body text           | `#1c1917`  | `#fafafa`  | 16.76:1 | Pass AA/AAA                                      |
| Secondary text      | `#292524`  | `#fafafa`  | 14.53:1 | Pass AA/AAA                                      |
| Tertiary text       | `#57534e`  | `#fafafa`  |  7.31:1 | Pass AA/AAA                                      |
| Surface text        | `#1c1917`  | `#ffffff`  | 17.49:1 | Pass AA/AAA                                      |
| Primary button      | `#ffffff`  | `#115e59`  |  7.58:1 | Pass AA/AAA                                      |
| Secondary button    | `#1c1917`  | `#e7e5e4`  | 13.93:1 | Pass AA/AAA                                      |
| Link                | `#115e59`  | `#fafafa`  |  7.27:1 | Pass AA/AAA; underline or context still required |
| Focus ring          | `#0e7490`  | `#fafafa`  |  5.13:1 | Pass non-text contrast                           |
| Strong input border | `#78716c`  | `#ffffff`  |  4.80:1 | Pass non-text contrast                           |
| Error               | `#991b1b`  | `#fef2f2`  |  7.60:1 | Pass AA/AAA                                      |
| Success             | `#166534`  | `#f0fdf4`  |  6.81:1 | Pass AA                                          |
| Warning             | `#78350f`  | `#fffbeb`  |  8.75:1 | Pass AA/AAA                                      |
| Information         | `#1e40af`  | `#eff6ff`  |  8.01:1 | Pass AA/AAA                                      |
| Disabled text       | `#57534e`  | `#e7e5e4`  |  6.08:1 | Pass AA despite disabled exemption               |

The pale success, warning, error, information, and accent colors are backgrounds only. They must not serve as text without their paired foreground. Thin decorative borders may use the lighter border token; interactive input boundaries use the strong border.

## Limitations

These measurements cover the light provisional theme only. Image-based content, dark mode, final brand colors, visited links, charts, data visualization, and overlays require later measurement. Automated Axe validation supplements but does not prove full WCAG compliance.
