import { deliverMedia } from "@/features/media/application/delivery";

export const runtime = "nodejs";

export async function GET(
  _request: Request,
  context: { params: Promise<{ storageKey: string }> },
) {
  const { storageKey } = await context.params;
  const response = await deliverMedia(storageKey).catch(() => null);
  return response ?? new Response(null, { status: 404 });
}
