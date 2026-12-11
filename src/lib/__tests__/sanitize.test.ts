import { describe, it, expect } from "vitest";
import { sanitizeBlogHtml } from "@/lib/sanitize";

describe("sanitizeBlogHtml", () => {
  it("strips script tags, event handlers, and javascript: hrefs", () => {
    const dirty =
      '<p>Hello</p><script>alert(1)</script><img src="x" onerror="alert(2)"><a href="javascript:alert(3)">Click</a>';
    const clean = sanitizeBlogHtml(dirty);
    expect(clean).toContain("<p>Hello</p>");
    expect(clean).not.toContain("<script");
    expect(clean).not.toContain("onerror");
    expect(clean).not.toContain("javascript:");
  });
});
