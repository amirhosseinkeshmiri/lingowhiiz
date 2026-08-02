# Motion System

Motion communicates feedback and spatial continuity; it is not decoration.

## Tokens

| Token           | Value | Use                                                     |
| --------------- | ----: | ------------------------------------------------------- |
| Instant         |   0ms | Immediate state changes                                 |
| Fast            | 120ms | Hover, focus-adjacent feedback                          |
| Normal          | 200ms | Standard component state changes                        |
| Slow            | 320ms | Small entrances or progress                             |
| Emphasized      | 450ms | Rare, meaningful transitions                            |
| Small distance  |   4px | Press/compact continuity                                |
| Medium distance |  12px | Future entrance continuity                              |
| Stagger         |  40ms | Rare grouped entrance, never required for comprehension |

Standard, entrance, exit, and emphasized easing curves live in `tokens.css`. Current controls transition color/border and use a one-pixel transform on active press. Spinner and skeleton are the only continuous animations.

## Reduced motion

`prefers-reduced-motion: reduce` collapses all animation/transition durations, removes skeleton shimmer, prevents smooth scrolling, and slows the spinner while retaining loading meaning. Functionality and status text remain intact. Avoid scroll hijacking, parallax, animated layout dimensions, large blur, and motion required to understand state.

The Phase 3 mobile drawer uses the normal duration and entrance easing with transform/opacity only. It slides from the RTL inline-start side and removes its entrance animation entirely under reduced motion.
