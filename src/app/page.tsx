import { ArrowRight, Braces, Database, FlaskConical, MousePointerClick, Rocket } from "lucide-react";
import Link from "next/link";
import { Target } from "@/components/marker";
import { BRAND } from "@/lib/brand";

const levels = [
  { Icon: FlaskConical, name: "Unit", checks: "Rules on their own: prices, order steps, permissions", when: "Every push" },
  { Icon: Database, name: "Integration", checks: "Server code with a real Postgres, including two people at once", when: "Every push" },
  { Icon: Braces, name: "API", checks: "Status codes, contract, roles and isolation", when: "Every push" },
  { Icon: MousePointerClick, name: "End to end", checks: "What a person does in the browser, plus accessibility", when: "Every push" },
  { Icon: Rocket, name: "Smoke", checks: "The published site is up and usable", when: "Every deploy" },
];

export default function Home() {
  return (
    <>
      <section className="hero band">
        <div>
          <h1>{BRAND.tagline}</h1>
          <p>Place orders, manage users, practise on every kind of element, break things. No account needed.</p>
          <div className="buttons">
            <Link href="/products" className="button">
              Open the app
              <ArrowRight size={18} aria-hidden="true" />
            </Link>
            <Link href="/practice" className="button outline">
              Practise automation
            </Link>
          </div>
        </div>
        <Target />
      </section>
      <section className="band" aria-labelledby="levels-title">
        <h2 id="levels-title">Five levels of tests watch over it</h2>
        <ul className="levels">
          {levels.map(({ Icon, name, checks, when }) => (
            <li key={name}>
              <Icon size={22} aria-hidden="true" />
              <h3>{name}</h3>
              <p>{checks}</p>
              <span>{when}</span>
            </li>
          ))}
        </ul>
      </section>
      <section className="band split">
        <div>
          <h2>Your own data, every time</h2>
          <p>Each visitor and each test gets separate sample products, deleted two hours after the last use. Tests run in parallel without getting in each other&apos;s way.</p>
        </div>
        <div>
          <h2>Bring your own automation</h2>
          <p>
            Point Playwright, Postman or any other tool at the <Link href="/api-docs">API</Link>. Each address can send 300 requests a minute. After that the
            answer is 429, which is worth a test too.
          </p>
        </div>
      </section>
    </>
  );
}
