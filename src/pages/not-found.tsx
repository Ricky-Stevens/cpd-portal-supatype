import { Link } from "wouter";
import { usePageMeta } from "../lib/hooks";
import { notFoundMeta } from "../site";

export function NotFoundPage() {
  usePageMeta(notFoundMeta);
  return (
    <div className="pt-24 text-center sm:pt-40">
      <h1 className="text-title">This page does not exist</h1>
      <p className="mt-4 text-muted">
        Go to the{" "}
        <Link href="/" className="text-ink underline decoration-edge underline-offset-4">
          goals
        </Link>{" "}
        or the{" "}
        <Link href="/timeline" className="text-ink underline decoration-edge underline-offset-4">
          timeline
        </Link>
        .
      </p>
    </div>
  );
}
