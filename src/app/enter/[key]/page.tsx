import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SignInForm } from "@/components/sign-in";
import { isOwnerKey } from "@/server/owner";

export const metadata: Metadata = { title: "Sign in", robots: { index: false, follow: false }, referrer: "no-referrer" };

export default async function OwnerPage({ params }: { params: Promise<{ key: string }> }) {
  if (!isOwnerKey((await params).key)) notFound();
  return (
    <div className="band narrow">
      <h1>Sign in</h1>
      <SignInForm />
    </div>
  );
}
