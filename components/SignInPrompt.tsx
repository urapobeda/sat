import Link from "next/link";

/**
 * Shared signed-out state: one sentence plus a Sign in button that returns the
 * student to the page they were on (the path must be allowed by getAuthReturnPath).
 */
export function SignInPrompt({ message, next }: { message: string; next?: string }) {
  const href = next ? `/auth?next=${encodeURIComponent(next)}` : "/auth";
  return (
    <div className="hub-card flex flex-col items-start gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
      <p className="text-sm text-slate-700">{message}</p>
      <Link className="hub-primary shrink-0" href={href}>
        Sign in
      </Link>
    </div>
  );
}
