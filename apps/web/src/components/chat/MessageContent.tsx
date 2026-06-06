import { parseMessageSegments } from "@/lib/utils";

/** Renders message text with clickable links (XSS-safe — no dangerouslySetInnerHTML). */
export function MessageContent({ content }: { content: string }) {
  const segments = parseMessageSegments(content);
  return (
    <span className="whitespace-pre-wrap break-words">
      {segments.map((segment, index) =>
        segment.type === "link" ? (
          <a
            key={index}
            href={segment.href}
            target="_blank"
            rel="noopener noreferrer"
            className="text-sky-500 underline underline-offset-2 hover:text-sky-400"
          >
            {segment.value}
          </a>
        ) : (
          <span key={index}>{segment.value}</span>
        ),
      )}
    </span>
  );
}
