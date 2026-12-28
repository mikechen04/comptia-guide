import Link from "next/link";

export default function NotFound() {
  return (
    <>
      <h1 className="text-3xl font-bold">Page not found</h1>
      <p className="mt-3 text-muted">This page doesn&apos;t exist, or it moved.</p>
      <Link href="/" className="mt-6 inline-block font-semibold text-accent underline underline-offset-4">
        Go to the home page
      </Link>
    </>
  );
}
