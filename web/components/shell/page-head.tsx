import type { ReactNode } from "react";
import { KolamArt } from "@/components/chart/kolam";

/** Coloured top of an inner page, with one kolam running off the edge. */
export function PageHead({ title, children, seed = 3 }: { title: string; children?: ReactNode; seed?: number }) {
  return (
    <div className="floor relative overflow-hidden">
      <KolamArt n={7} seed={seed} colored className="absolute -bottom-56 -right-20 w-72 md:-bottom-32 xl:-bottom-56 md:-right-10 md:w-[22rem] xl:w-[30rem]" />
      <div className="shell relative pb-24 pt-8 md:pb-16 md:pt-14">
        <h1 className="max-w-[12ch] xl:max-w-[16ch]">{title}</h1>
        {children && <div className="mt-4 max-w-[40ch] text-lg md:text-xl">{children}</div>}
      </div>
    </div>
  );
}
