# Typography

## Font decision and license status

No font asset or license exists in the repository. No proprietary or remote font was added. The provisional stack is `Tahoma, Arial, "Noto Sans Arabic", sans-serif`; availability depends on the operating system, so visual metrics may vary. A final self-hosted Persian font requires a verified license and performance review.

Technical values use the system monospace stack and isolated `dir="ltr"`/`bdi` only where the value genuinely requires it. The surrounding component stays RTL.

The Phase 3 public shell uses the same scale: navigation and footer links never drop below body-small, the mobile drawer uses body-size labels and 48px rows, and long Persian labels wrap without letter-spacing adjustments. Logo imagery is absent, so the text brand mark inherits the verified system stack.

## Scale

| Role               | Size                     | Line height | Typical weight |
| ------------------ | ------------------------ | ----------- | -------------- |
| Display            | fluid 40–72px            | 1.35        | 700            |
| H1                 | fluid 32–48px            | 1.5         | 700            |
| H2                 | fluid 28–36px            | 1.5         | 700            |
| H3                 | 24px                     | 1.5         | 700            |
| H4                 | 20px                     | 1.5         | 700            |
| H5                 | 18px                     | 1.5         | 700            |
| Body large         | 18px                     | 1.85        | 400            |
| Body               | 16px                     | 1.85        | 400            |
| Body small / label | 15px                     | 1.85        | 400 / 700      |
| Caption            | 13px                     | 1.85        | 400            |
| Button             | inherited, normally 16px | 1.2         | 700            |
| Numeric/technical  | context size             | context     | 400–700        |

## Usage

Use one H1 per page and preserve heading order. Fluid display/H1/H2 sizes support long Persian headings without fixed desktop assumptions. Body text should stay near the content-width token. Do not tighten Persian letter spacing. Use `bdi` for mixed-script identifiers and preserve Persian line height on mobile. Captions never replace labels or critical instructions.
