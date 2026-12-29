import { sharePages, shareImagePath } from "@/lib/seo";
import { drawShareImage } from "@/lib/seo/share-image";

const byImage = () => new Map([...sharePages().values()].map((p) => [shareImagePath(p), p]));

/** Made once, while the site is built. */
export const generateStaticParams = () => [...byImage().keys()].map((image) => ({ path: image.split("/").slice(2) }));

export async function GET(_: Request, { params }: RouteContext<"/share/[...path]">) {
  const page = byImage().get(`/share/${(await params).path.join("/")}`);
  return page ? drawShareImage(page) : new Response("Not found", { status: 404 });
}
