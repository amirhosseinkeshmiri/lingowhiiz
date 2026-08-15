import type { ReactNode } from "react";

const inlinePattern = /(\*\*[^*\n]+\*\*|\*[^*\n]+\*|\[[^\]\n]+\]\([^\s)]+\))/g;

export function safeContentUrl(value: string) {
  if (
    value.startsWith("//") ||
    value.includes("\\") ||
    /[\u0000-\u001f\u007f]/.test(value)
  )
    return null;
  try {
    const url = new URL(value, "https://lingowhiiz.invalid");
    if (!["http:", "https:", "mailto:", "tel:"].includes(url.protocol))
      return null;
    return value.startsWith("/") && !value.startsWith("//")
      ? `${url.pathname}${url.search}${url.hash}`
      : value;
  } catch {
    return null;
  }
}

function Inline({ text }: { text: string }) {
  const parts = text.split(inlinePattern);
  return parts.map((part, index): ReactNode => {
    if (part.startsWith("**") && part.endsWith("**"))
      return <strong key={index}>{part.slice(2, -2)}</strong>;
    if (part.startsWith("*") && part.endsWith("*"))
      return <em key={index}>{part.slice(1, -1)}</em>;
    const link = /^\[([^\]]+)\]\(([^\s)]+)\)$/.exec(part);
    if (link) {
      const href = safeContentUrl(link[2] ?? "");
      return href ? (
        <a key={index} href={href}>
          {link[1]}
        </a>
      ) : (
        <span key={index}>{link[1]}</span>
      );
    }
    return part;
  });
}

export function SafeMarkdown({ source }: { source: string }) {
  const blocks: ReactNode[] = [];
  const lines = source.replace(/\r\n?/g, "\n").split("\n");
  let paragraph: string[] = [];
  let list: string[] = [];

  const flushParagraph = () => {
    if (!paragraph.length) return;
    const text = paragraph.join(" ").trim();
    if (text)
      blocks.push(
        <p key={`p-${blocks.length}`}>
          <Inline text={text} />
        </p>,
      );
    paragraph = [];
  };
  const flushList = () => {
    if (!list.length) return;
    blocks.push(
      <ul key={`ul-${blocks.length}`}>
        {list.map((item, index) => (
          <li key={index}>
            <Inline text={item} />
          </li>
        ))}
      </ul>,
    );
    list = [];
  };

  for (const line of lines) {
    const heading = /^(#{2,3})\s+(.+)$/.exec(line.trim());
    const item = /^[-*]\s+(.+)$/.exec(line.trim());
    if (heading) {
      flushParagraph();
      flushList();
      const text = heading[2] ?? "";
      blocks.push(
        heading[1]?.length === 2 ? (
          <h2 key={`h-${blocks.length}`}>
            <Inline text={text} />
          </h2>
        ) : (
          <h3 key={`h-${blocks.length}`}>
            <Inline text={text} />
          </h3>
        ),
      );
    } else if (item) {
      flushParagraph();
      list.push(item[1] ?? "");
    } else if (!line.trim()) {
      flushParagraph();
      flushList();
    } else {
      flushList();
      paragraph.push(line.trim());
    }
  }
  flushParagraph();
  flushList();
  return <div className="content-prose">{blocks}</div>;
}
