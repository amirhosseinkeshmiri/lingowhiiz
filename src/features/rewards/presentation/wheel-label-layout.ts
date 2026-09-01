const WHEEL_CENTER = 50;
const WHEEL_RADIUS = 50;
const INNER_SAFE_RADIUS_PERCENT = 28;
const OUTER_SAFE_RADIUS_PERCENT = 42;
const MAX_LABEL_WIDTH_PERCENT = 28;
const LABEL_WIDTH_SAFETY_FACTOR = 0.94;

function round(value: number) {
  return Math.round(value * 1_000) / 1_000;
}

function degreesToRadians(angle: number) {
  return (angle * Math.PI) / 180;
}

function clamp(value: number, minimum: number, maximum: number) {
  return Math.min(maximum, Math.max(minimum, value));
}

function readableTangentRotation(midpointAngle: number) {
  let rotation = midpointAngle + 90;
  while (rotation > 180) rotation -= 360;
  while (rotation <= -180) rotation += 360;
  if (rotation > 90) rotation -= 180;
  if (rotation < -90) rotation += 180;
  return round(rotation);
}

function validateSegment(index: number, segmentCount: number) {
  if (!Number.isInteger(segmentCount) || segmentCount < 1)
    throw new RangeError("Segment count must be a positive integer.");
  if (!Number.isInteger(index) || index < 0 || index >= segmentCount)
    throw new RangeError("Segment index is outside the wheel.");
}

/**
 * Presentation-only geometry for a prize label. Percent values use the wheel
 * diameter as their coordinate space, so the same layout scales without DOM
 * measurement on every viewport.
 */
export function rewardWheelLabelLayout(index: number, segmentCount: number) {
  validateSegment(index, segmentCount);

  const segmentAngle = 360 / segmentCount;
  const startAngle = -90 + index * segmentAngle;
  const endAngle = startAngle + segmentAngle;
  const midpointAngle = (startAngle + endAngle) / 2;
  const midpointRadians = degreesToRadians(midpointAngle);
  const safeAngularPadding = clamp(segmentAngle * 0.12, 2.4, 8);
  const usableAngularSpan = segmentAngle - safeAngularPadding * 2;
  const labelRadiusPercent =
    (INNER_SAFE_RADIUS_PERCENT + OUTER_SAFE_RADIUS_PERCENT) / 2;

  // The inner edge of the radial band has the narrowest chord, so sizing from
  // it guarantees the whole tangential label box remains inside the wedge.
  const availableChordPercent =
    2 *
    INNER_SAFE_RADIUS_PERCENT *
    Math.sin(degreesToRadians(usableAngularSpan / 2));
  const maxWidthPercent = Math.min(
    MAX_LABEL_WIDTH_PERCENT,
    availableChordPercent * LABEL_WIDTH_SAFETY_FACTOR,
  );
  const fontScale = clamp(1.2 - segmentCount * 0.04, 0.7, 1);

  return {
    startAngle: round(startAngle),
    endAngle: round(endAngle),
    midpointAngle: round(midpointAngle),
    safeAngularPadding: round(safeAngularPadding),
    usableAngularSpan: round(usableAngularSpan),
    innerSafeRadiusPercent: INNER_SAFE_RADIUS_PERCENT,
    outerSafeRadiusPercent: OUTER_SAFE_RADIUS_PERCENT,
    labelRadiusPercent,
    xPercent: round(
      WHEEL_CENTER + Math.cos(midpointRadians) * labelRadiusPercent,
    ),
    yPercent: round(
      WHEEL_CENTER + Math.sin(midpointRadians) * labelRadiusPercent,
    ),
    rotation: readableTangentRotation(midpointAngle),
    maxWidthPercent: round(maxWidthPercent),
    maxHeightPercent: OUTER_SAFE_RADIUS_PERCENT - INNER_SAFE_RADIUS_PERCENT,
    availableChordPercent: round(availableChordPercent),
    fontScale: round(fontScale),
    maxLines: 3,
  };
}

function pointOnWheel(angle: number) {
  const radians = degreesToRadians(angle);
  return {
    x: round(WHEEL_CENTER + Math.cos(radians) * WHEEL_RADIUS),
    y: round(WHEEL_CENTER + Math.sin(radians) * WHEEL_RADIUS),
  };
}

/** Returns one normalized SVG wedge without affecting spin/result geometry. */
export function rewardWheelSlicePath(index: number, segmentCount: number) {
  validateSegment(index, segmentCount);
  const segmentAngle = 360 / segmentCount;
  const start = pointOnWheel(-90 + index * segmentAngle);
  const end = pointOnWheel(-90 + (index + 1) * segmentAngle);
  const largeArcFlag = segmentAngle > 180 ? 1 : 0;

  return [
    `M ${WHEEL_CENTER} ${WHEEL_CENTER}`,
    `L ${start.x} ${start.y}`,
    `A ${WHEEL_RADIUS} ${WHEEL_RADIUS} 0 ${largeArcFlag} 1 ${end.x} ${end.y}`,
    "Z",
  ].join(" ");
}
