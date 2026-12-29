import { usePageMeta } from "../lib/hooks";
import { notFoundMeta } from "../site";

export function NotFoundPage() {
  usePageMeta(notFoundMeta);
  return (
    <div className="flex h-screen items-center justify-center font-[system-ui] text-black dark:text-stone-900">
      <h2 className="mr-5 border-r border-current/30 py-0 pr-[23px] text-2xl leading-[49px] font-medium">
        404
      </h2>
      <p className="text-sm leading-[49px]">This page could not be found.</p>
    </div>
  );
}
