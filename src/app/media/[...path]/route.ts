import { deliverMedia } from "@/features/media/application/delivery";

export const runtime = "nodejs";

export async function GET(
  _request: Request,
  context: { params: Promise<{ path: string[] }> },
) {
  const segments = (await context.params).path;
  const response = await deliverMedia(segments.join("/")).catch(() => null);
  return response ?? new Response(null, { status: 404 });
}
