export interface Finding {
  line: number;
  kind: "local path" | "email" | "password or token" | "personal document";
}

export const isText = (file: string) => /\.(md|html?|txt|csv|json|jsonl|xml|ya?ml|log|sql|sh|ps1|[cm]?[jt]s)$/i.test(file);

const ANY_CASE = "gi";
const PATTERNS: [Finding["kind"], RegExp][] = [
  ["local path", /(?<![a-z])[a-z]:[\\/](?![\\/])[^\s"'<>|)]+/gi],
  ["local path", /file:\/\/\S+/gi],
  ["local path", /(?<![\w.:/-])\/(?:home|Users|root|tmp|var\/folders)\/[^\s"'<>|)]+/g],
  // Addresses under example.com and .test are reserved for examples, so they belong to nobody.
  ["email", /[\w.+-]+@(?!(?:[\w-]+\.)*example\.(?:com|org|net)\b)(?![\w.-]+\.test\b)[\w-]+(?:\.[\w-]+)+/gi],
  ["password or token", /\b(?:Bearer\s+[\w.~+/-]{16,}|eyJ[\w-]{8,}\.[\w-]{8,}|gh[pousr]_\w{20,}|github_pat_\w{20,}|AKIA[A-Z0-9]{16}|xox[abp]-[\w-]{10,})/g],
  ["password or token", /-----BEGIN [A-Z ]*PRIVATE KEY-----/g],
  ["password or token", /\b[a-z][a-z0-9+]*:\/\/[^\s:/@]+:(?!\*+@)[^\s@/]+@/gi],
  ["personal document", /\b\d{3}\.\d{3}\.\d{3}-\d{2}\b/g],
];

const LABELLED = new RegExp(String.raw`\b(?:password|passwd|pwd|senha|secret|token|api[ _-]?key|chave)["'*\`]*\s*[:=]\s*["'\`*]*([^\s"'\`<>|,;]{6,})([^\n|]*)`, ANY_CASE);
const NOT_A_VALUE = /^(?:required|missing|invalid|hidden|masked|removed|expired|correct|wrong|empty|oculta|omitida|obrigat[óo]ria?|inv[áa]lida?)\b|^[*•x.]+$|^\$?\{|^process\./i;

/** "Password: abc123" has a value. "Password: whatever the person typed" is a sentence. */
function hasLabelledSecret(line: string): boolean {
  return [...line.matchAll(LABELLED)].some(([, value, rest]) => !NOT_A_VALUE.test(value!) && (/[\d!@#$%&*_+=]/.test(value!) || !/[a-z]{2}/i.test(rest!)));
}

/** What must not be in a document that other people read. It never returns the value itself. */
export function findSensitive(text: string): Finding[] {
  return text.split(/\r?\n/).flatMap((raw, index) => {
    // A picture inside an HTML file is a long random text. People check the pictures.
    const line = raw.replace(/data:[\w/+.-]+;base64,[\w+/=]+/g, "");
    const kinds = PATTERNS.filter(([, pattern]) => line.search(pattern) >= 0).map(([kind]) => kind);
    if (hasLabelledSecret(line)) kinds.push("password or token");
    return [...new Set(kinds)].map((kind) => ({ line: index + 1, kind }));
  });
}
