import { describe, expect, it } from "vitest";
import { groupReadyHostEmail, groupReadyMemberEmail, invitationEmail, magicLinkEmail, namesDrawnEmail, reminderEmail, wishlistNudgeEmail } from ".";

describe("email templates", () => {
  it("render html and text with the action link", () => {
    const url = "http://localhost:3000/x?a=1&b=2";
    for (const email of [
      magicLinkEmail({ url }),
      invitationEmail({ url, inviterName: "sean", groupName: "Office", eventAt: new Date("2026-12-24T10:00:00Z"), budget: 1500 }),
      namesDrawnEmail({ url, groupName: "Office", organizer: "sean" }),
      namesDrawnEmail({ url, groupName: "Office", organizer: "sean", reshuffled: true }),
      groupReadyHostEmail({ url, groupName: "Office", memberCount: 5 }),
      groupReadyMemberEmail({ url, groupName: "Office", organizer: "sean" }),
      reminderEmail({ url, groupName: "Office", eventAt: new Date("2026-12-24T10:00:00Z"), drawn: true }),
      wishlistNudgeEmail({ url, groupName: "Office" }),
    ]) {
      expect(email.subject.length).toBeGreaterThan(0);
      expect(email.html).toContain("http://localhost:3000/x?a=1&amp;b=2");
      expect(email.text).toContain(url);
      expect(email.html.startsWith("<!doctype html>")).toBe(true);
    }
  });

  it("escapes user-controlled text in html", () => {
    const email = invitationEmail({ url: "http://x", inviterName: "<b>me</b>", groupName: "A & B", eventAt: null, budget: null });
    expect(email.html).toContain("&lt;b&gt;me&lt;/b&gt;");
    expect(email.html).not.toContain("<b>me</b>");
    expect(email.text).not.toContain("Budget");
    expect(email.text).toContain("A & B");
    expect(invitationEmail({ url: "http://x", inviterName: "s", groupName: "G", eventAt: null, budget: 1500 }).text).toContain("₱1,500");
  });

  it("reads like a note: a greeting by name, no hidden preview text, no exclamation-mark subjects", () => {
    const named = namesDrawnEmail({ url: "http://x", groupName: "Office", organizer: "sean", name: "Tita <Baby>" });
    expect(named.text.startsWith("Hi Tita <Baby>,")).toBe(true);
    expect(named.html).toContain("Hi Tita &lt;Baby&gt;,");
    expect(namesDrawnEmail({ url: "http://x", groupName: "Office", organizer: "sean" }).text.startsWith("Hi,")).toBe(true);
    for (const email of [named, groupReadyHostEmail({ url: "http://x", groupName: "Office", memberCount: 5 })]) {
      expect(email.html).not.toContain("display:none");
      expect(email.subject).not.toContain("!");
    }
  });
});
