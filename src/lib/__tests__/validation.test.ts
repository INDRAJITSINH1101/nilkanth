import { describe, it, expect } from "vitest";
import { contactSchema, loginSchema, safeImageUrlSchema, safeUrlSchema } from "@/lib/validation";

describe("validation schemas", () => {
  it("validates contactSchema", () => {
    expect(
      contactSchema.safeParse({
        full_name: "Aarav Patel",
        phone: "+91 9876543210",
        email: "aarav@example.com",
        service_interest: "Architecture Design",
        project_location: "Ahmedabad",
        message: "Looking for turnkey bungalow design.",
      }).success
    ).toBe(true);

    expect(contactSchema.safeParse({ full_name: "A", phone: "12" }).success).toBe(false);
  });

  it("validates loginSchema", () => {
    expect(loginSchema.safeParse({ username: "admin", password: "StrongPassword1" }).success).toBe(true);
    expect(loginSchema.safeParse({ username: "bad user!", password: "123" }).success).toBe(false);
  });

  it("validates safeUrlSchema and safeImageUrlSchema", () => {
    expect(safeUrlSchema.safeParse("javascript:alert(1)").success).toBe(false);
    expect(safeUrlSchema.safeParse("//evil.com/x.png").success).toBe(false);
    expect(safeUrlSchema.safeParse("/images/a.jpg").success).toBe(true);
    expect(safeUrlSchema.safeParse("https://a.com/x.png").success).toBe(true);

    process.env.IMAGE_HOSTS = "cdn.example.com";
    expect(safeImageUrlSchema.safeParse("/images/a.jpg").success).toBe(true);
    expect(safeImageUrlSchema.safeParse("https://cdn.example.com/x.png").success).toBe(true);
    expect(safeImageUrlSchema.safeParse("https://evil.com/x.png").success).toBe(false);
    delete process.env.IMAGE_HOSTS;
  });
});
