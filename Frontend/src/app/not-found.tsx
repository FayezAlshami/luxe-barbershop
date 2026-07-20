import Link from "next/link";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-primary-dark px-4 text-center text-primary-foreground">
      <h1 className="text-2xl font-semibold">404</h1>
      <p className="max-w-md text-sm text-primary-foreground/80">
        This page does not exist, or the link used an invalid language code.
      </p>
      <Link
        href="/nl"
        className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:opacity-90"
      >
        Go to homepage (NL)
      </Link>
    </div>
  );
}
