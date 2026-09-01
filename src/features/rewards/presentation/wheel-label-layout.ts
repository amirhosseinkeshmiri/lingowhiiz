const LABEL_RADIUS_PERCENT = 36;
const MAX_LABEL_WIDTH_PERCENT = 24;
const MIN_LABEL_WIDTH_PERCENT = 14;

function round(value: number) {
  return Math.round(value * 1_000) / 1_000;
}

function readableTangentRotation(midpointAngle: number) {
  let rotation = midpointAngle + 90;
  while (rotation > 180) rotation -= 360;
  while (rotation <= -180) rotation += 360;
  if (rotation > 90) rotation -= 180;
  if (rotation < -90) rotation += 180;
  return round(rotation);
}

export function rewardWheelLabelLayout(index: number, segmentCount: number) {
  if (!Number.isInteger(segmentCount) || segmentCount < 1)
    throw new RangeError("Segment count must be a positive integer.");
  if (!Number.isInteger(index) || index < 0 || index >= segmentCount)
    throw new RangeError("Segment index is outside the wheel.");

  const segmentAngle = 360 / segmentCount;
  const startAngle = -90 + index * segmentAngle;
  const endAngle = startAngle + segmentAngle;
  const midpointAngle = (startAngle + endAngle) / 2;
  const midpointRadians = (midpointAngle * Math.PI) / 180;
  const availableChord =
    2 * (LABEL_RADIUS_PERCENT / 100) * Math.sin((segmentAngle * Math.PI) / 360);
  const maxWidthPercent = Math.min(
    MAX_LABEL_WIDTH_PERCENT,
    Math.max(MIN_LABEL_WIDTH_PERCENT, availableChord * 86),
  );

  return {
    startAngle: round(startAngle),
    endAngle: round(endAngle),
    midpointAngle: round(midpointAngle),
    xPercent: round(50 + Math.cos(midpointRadians) * LABEL_RADIUS_PERCENT),
    yPercent: round(50 + Math.sin(midpointRadians) * LABEL_RADIUS_PERCENT),
    rotation: readableTangentRotation(midpointAngle),
    maxWidthPercent: round(maxWidthPercent),
  };
}
