import { evaluate } from "@mdx-js/mdx";
import * as runtime from "react/jsx-runtime";
import remarkGfm from "remark-gfm";

/** Renders an MDX file from the repo on the server. No MDX code reaches the phone. */
export async function Mdx({ source }: { source: string }) {
  "use cache";
  const { default: Content } = await evaluate(source, { ...runtime, remarkPlugins: [remarkGfm] });
  return (
    <div className="prose max-w-[66ch]">
      <Content />
    </div>
  );
}
