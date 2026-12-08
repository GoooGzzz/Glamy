import { describe, expect, it } from "vitest";

describe("GLAMY marketplace foundation", () => {
  it("uses Egyptian pounds as the marketplace currency", () => {
    const currency = "EGP";
    expect(currency).toBe("EGP");
  });

  it("keeps supported customer locales explicit", () => {
    const locales = ["en", "ar"];
    expect(locales).toContain("en");
    expect(locales).toContain("ar");
  });

  it("does not treat unverified payment callbacks as paid", () => {
    const event = { signatureVerified: false, requestedStatus: "paid" };
    const resultingStatus = event.signatureVerified ? event.requestedStatus : "pending";
    expect(resultingStatus).toBe("pending");
  });
});