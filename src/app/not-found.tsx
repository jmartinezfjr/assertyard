import Link from "next/link";

export default function NotFound() {
  return (
    <div className="band">
      <h1>Page not found</h1>
      <p>
        The address may be wrong. <Link href="/">Go to the home page</Link>
      </p>
    </div>
  );
}
