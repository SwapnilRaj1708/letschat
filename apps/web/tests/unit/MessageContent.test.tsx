import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { MessageContent } from "@/components/chat/MessageContent";

describe("MessageContent", () => {
  it("renders URLs as external links", () => {
    render(<MessageContent content="visit https://example.com today" />);
    const link = screen.getByRole("link", { name: "https://example.com" });
    expect(link).toHaveAttribute("href", "https://example.com");
    expect(link).toHaveAttribute("target", "_blank");
    expect(link).toHaveAttribute("rel", "noopener noreferrer");
  });

  it("renders plain text without links", () => {
    render(<MessageContent content="just text" />);
    expect(screen.queryByRole("link")).toBeNull();
    expect(screen.getByText("just text")).toBeInTheDocument();
  });
});
