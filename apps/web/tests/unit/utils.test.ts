import { describe, expect, it } from "vitest";
import { formatFileSize, getInitials, parseMessageSegments, truncate } from "@/lib/utils";

describe("parseMessageSegments", () => {
  it("splits text and links", () => {
    const segments = parseMessageSegments("see https://example.com now");
    expect(segments).toHaveLength(3);
    expect(segments[0]).toEqual({ type: "text", value: "see " });
    expect(segments[1]).toEqual({
      type: "link",
      value: "https://example.com",
      href: "https://example.com",
    });
    expect(segments[2]).toEqual({ type: "text", value: " now" });
  });

  it("returns a single text segment when there is no link", () => {
    expect(parseMessageSegments("plain text")).toEqual([{ type: "text", value: "plain text" }]);
  });
});

describe("getInitials", () => {
  it("derives initials from a full name", () => {
    expect(getInitials("Ada Lovelace")).toBe("AL");
    expect(getInitials("Cher")).toBe("C");
    expect(getInitials("  ")).toBe("?");
  });
});

describe("formatFileSize", () => {
  it("formats bytes into human units", () => {
    expect(formatFileSize(512)).toBe("512 B");
    expect(formatFileSize(2048)).toBe("2.0 KB");
    expect(formatFileSize(5 * 1024 * 1024)).toBe("5.0 MB");
  });
});

describe("truncate", () => {
  it("truncates strings longer than max", () => {
    expect(truncate("abcdef", 4)).toBe("abc…");
    expect(truncate("ab", 4)).toBe("ab");
  });
});
