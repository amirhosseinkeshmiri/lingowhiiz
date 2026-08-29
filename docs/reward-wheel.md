# Reward Wheel V1

## Overview

The public `/wheel` experience is visible to guests, but only an authenticated active user can create a spin. OTP login preserves `/wheel` as the safe return path. The browser never chooses or submits a result.

## Data model

- `RewardWheel`: future-ready campaign record. V1 permits one `PUBLISHED` wheel through a partial unique PostgreSQL index.
- `RewardWheelSegment`: 4–12 equal-sized visual segments at publication, each with an independent positive decimal probability weight and stable order.
- `RewardPrize`: reusable reward definition with optional finite `stock`; `null` means unlimited and zero means exhausted.
- `RewardWheelSpin`: one immutable result per `(userId, wheelId)`, with segment/prize/value snapshots and fulfillment status.

Foreign keys use restrictive deletes for historical records. Used segments are disabled rather than deleted. Database checks reject negative inventory, invalid campaign windows, non-positive weights, and negative values.

## Trusted spin flow

1. The same-origin POST handler requires a valid session.
2. A serializable transaction loads the only published wheel and checks its server-derived campaign state.
3. A per-user/per-wheel PostgreSQL advisory transaction lock serializes concurrent attempts.
4. The unique `(userId, wheelId)` constraint provides final duplicate protection.
5. Disabled segments, inactive prizes, exhausted stock, and invalid weights are excluded.
6. `node:crypto.randomInt` selects from normalized fixed-point weight units. Visual slice size never affects probability.
7. Finite stock is conditionally decremented in the same transaction before the immutable spin snapshot is created.
8. Only a safe snapshot and selected segment order are returned; weights, inventory, internal names, and other users' data are never returned.

## Campaign and spin policy

V1 implements `ONCE_PER_USER`: one finalized spin per authenticated user per wheel. A wheel must be published, active, inside its optional start/end window, and have an eligible prize. Server states are `UPCOMING`, `ACTIVE`, `ENDED`, and `INACTIVE`.

## Admin

Permissions:

- `reward_wheels.view`
- `reward_wheels.create`
- `reward_wheels.edit`
- `reward_wheels.publish`
- `reward_wheel_results.view`
- `reward_wheel_results.manage`

Administrators can manage campaigns, prizes, finite/unlimited inventory, segments, order and weights, publish one V1 wheel, inspect paginated/filterable results, and update fulfillment. Each action rechecks permission and same-origin headers. Creation, publication, configuration, weight/prize assignment, inventory, segment removal/disable, and fulfillment changes are audited with non-sensitive summaries.

## Accessibility and animation

The wheel is decorative and paired with textual status/result content. The spin button is a semantic keyboard control, result changes use a polite live region, decorative reward objects are hidden from assistive technology, and reduced motion shortens the reveal. Segment labels supplement color, and persisted result text is authoritative.

## Security decisions

- No client input accepts a prize, segment, value, stock, or probability.
- Same-origin checks protect mutation endpoints/actions in addition to SameSite session cookies.
- Result lookup always derives the user ID from the session or server render.
- Serializable transactions, advisory locks, conditional stock updates, and unique constraints protect concurrency.
- Historical snapshots prevent later prize edits from rewriting past results.
- Admin navigation visibility is not authorization; every action/page enforces explicit permissions.

## V1 limitations and extension points

- One published public wheel at a time.
- Equal visual segment sizes even when weights differ.
- Manual fulfillment only; no coupons, payments, SMS/email delivery, points, referrals, paid spins, or cash rewards.
- Only `ONCE_PER_USER` is implemented. Future migrations may add daily/custom policies.
- No automatic development rewards are seeded; production never depends on demo offers.
- Multiple simultaneous public campaigns, course-specific rewards, coupon generation, and notifications are deferred.
