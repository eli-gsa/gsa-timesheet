import Link from "next/link";

export default function NotFound() {
  return (
    <div className="flex min-h-full flex-1 items-center justify-center px-4">
      <div className="max-w-sm text-center">
        <p className="mb-2 text-[13px] font-semibold tracking-wide text-[#2570c8]">404</p>
        <h1 className="page-title mb-1">Page not found</h1>
        <p className="mb-5 text-[13.5px] text-[#52514e]">
          The page you are looking for does not exist or has moved.
        </p>
        <Link href="/" className="btn btn-primary">
          Go to home
        </Link>
      </div>
    </div>
  );
}
