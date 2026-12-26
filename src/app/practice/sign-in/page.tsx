import type { Metadata } from "next";
import { PracticeAccounts, SignInForm } from "@/components/sign-in";

export const metadata: Metadata = { title: "Sign in" };

export default function PracticeSignInPage() {
  return (
    <>
      <h1>Sign in</h1>
      <p>You never need an account here. This page exists so you can automate signing in, signing out and the difference between two roles.</p>
      <div className="login">
        <section aria-labelledby="accounts-title" className="panel yellow">
          <h2 id="accounts-title">1. Get accounts</h2>
          <p>They work until two hours after their last use.</p>
          <PracticeAccounts />
        </section>
        <section aria-labelledby="sign-in-title" className="panel">
          <h2 id="sign-in-title">2. Sign in</h2>
          <SignInForm />
        </section>
      </div>
    </>
  );
}
