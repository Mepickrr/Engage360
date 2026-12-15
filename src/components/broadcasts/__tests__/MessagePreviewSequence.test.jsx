import React from "react";
import { render, screen, fireEvent, within } from "@testing-library/react";
import MessagePreviewSequence from "../MessagePreviewSequence";
import { BROADCASTS } from "../data";

const ofd = BROADCASTS.find((b) => b.id === "271688");

describe("ofd broadcast data", () => {
  test("multichannel sequence: WhatsApp primary (2 category-change + 2 pausing fallbacks), WhatsApp + SMS follow-ups 6 hr after failure", () => {
    expect(ofd.sequence.map((s) => [s.label, s.channel, s.smartRetry])).toEqual([
      ["Primary", "whatsapp", true], ["Follow-up 1", "whatsapp", true], ["Follow-up 2", "sms", false],
    ]);
    const [primary, fu1, fu2] = ofd.sequence;
    expect(primary.groups.map((g) => [g.id, g.slots.length])).toEqual([["primary", 1], ["categoryChange", 2], ["templatePaused", 2]]);
    [fu1, fu2].forEach((s) => expect(s.condition).toBe("6 hr after · Primary broadcast failed"));
    const names = ofd.sequence.flatMap((s) => s.groups.flatMap((g) => g.slots.map((sl) => sl.name)));
    expect(new Set(names).size).toBe(names.length);
  });

  test("every slot's retry attempts add up to its category volumes", () => {
    ofd.sequence.flatMap((s) => s.groups.flatMap((g) => g.slots)).forEach((sl) => {
      ["sent", "delivered", "clicked"].forEach((k) => {
        const byCat = Object.values(sl.byCategory).reduce((t, v) => t + v[k], 0);
        expect(sl.attempts.reduce((t, a) => t + a[k], 0)).toBe(byCat);
      });
    });
  });

  test("top-level totals come from the sequence; failures add up to undelivered", () => {
    expect(Object.values(ofd.failures).reduce((a, b) => a + b, 0)).toBe(ofd.sent - ofd.delivered);
    expect(ofd.templates.map((t) => t.category)).toEqual(["utility", "marketing"]);
    expect(ofd.templates[1].sent).toBe(14);
  });
});

describe("MessagePreviewSequence", () => {
  beforeEach(() => render(<MessagePreviewSequence sequence={ofd.sequence} />));

  test("Primary step and Primary group are preselected: first send time, Utility + small Marketing volume, retry split", () => {
    expect(screen.getByTestId("preview-step-primary")).toHaveAttribute("aria-selected", "true");
    expect(screen.getByTestId("preview-group-primary")).toHaveAttribute("aria-selected", "true");
    const slot = screen.getByTestId("preview-slot-primary-1");
    expect(within(slot).getByTestId("slot-first-sent")).toHaveTextContent("14 Dec 2026, 09:00 AM");
    expect(within(within(slot).getByTestId("slot-header")).getByText("Marketing")).toBeInTheDocument();
    expect(within(within(slot).getByTestId("slot-header")).queryByText("Utility")).not.toBeInTheDocument();
    // template analytics: Utility + Marketing + Total cards, with orders and revenue
    const table = within(slot).getByTestId("slot-category-table");
    expect(within(table).getByTestId("cat-utility-orders")).toHaveTextContent(String(Math.round(2310 * 0.18)));
    expect(within(table).getByTestId("cat-utility-revenue")).toHaveTextContent("₹2,24,640.00");
    expect(within(table).getByTestId("cat-total-orders")).toHaveTextContent("416");
    expect(within(table).getByTestId("cat-utility-delivered").nextSibling).toHaveTextContent("88.0% of sent");
    expect(within(slot).getByTestId("cat-utility-sent")).toHaveTextContent("18,420");
    expect(within(slot).getByTestId("cat-marketing-sent")).toHaveTextContent("14");
    expect(within(slot).getByTestId("cat-total-sent")).toHaveTextContent("18,434");
    // only what smart retry re-sent (1,060 + 340) and delivered (712 + 190); no attempt count, no split
    expect(within(slot).getByTestId("retry-total-re-attempted")).toHaveTextContent("1,400");
    expect(within(slot).getByTestId("retry-total-delivered")).toHaveTextContent("902");
    expect(within(slot).getByTestId("retry-total-delivered")).toHaveTextContent("64.4%");
    // uplift vs first attempt: 902 / 15,320 extra deliveries; rate 15,320 → 16,222 of 18,434 sent
    expect(within(slot).getByTestId("retry-uplift-value")).toHaveTextContent("+5.9%");
    expect(within(slot).getByTestId("retry-uplift-rate")).toHaveTextContent("Delivery rate 83.1% → 88.0%");
    expect(within(slot).getByTestId("retry-total-read")).toBeInTheDocument();
    expect(within(slot).getByTestId("retry-total-clicked")).toBeInTheDocument();
    expect(within(slot).queryByTestId("retry-summary-toggle")).not.toBeInTheDocument();
    expect(within(slot).queryByTestId("retry-breakdown")).not.toBeInTheDocument();
    expect(within(slot).queryByText(/retry rounds|still failed|smart retry 1/i)).not.toBeInTheDocument();
  });

  test("category change: Fallback 1 is Utility-only and Paused; Fallback 2 never ran", () => {
    fireEvent.click(screen.getByTestId("preview-group-categoryChange"));
    let slot = screen.getByTestId("preview-slot-categoryChange-1");
    expect(within(slot).getByTestId("slot-status")).toHaveTextContent("Paused");
    expect(within(slot).getByTestId("slot-first-sent")).toHaveTextContent("09:42 AM");
    expect(within(slot).queryByTestId("cat-marketing-sent")).not.toBeInTheDocument();
    expect(within(slot).getByTestId("slot-retry-table")).toBeInTheDocument();

    fireEvent.click(screen.getByTestId("fallback-step-categoryChange-2"));
    slot = screen.getByTestId("preview-slot-categoryChange-2");
    expect(within(slot).getByTestId("slot-first-sent")).toHaveTextContent("Not sent");
    expect(within(slot).getByTestId("slot-not-run")).toBeInTheDocument();
    expect(within(slot).queryByTestId("slot-category-table")).not.toBeInTheDocument();
  });

  test("template pausing: Fallback 1 Disabled, Fallback 2 Active with sent/delivered/read/clicked by attempt", () => {
    fireEvent.click(screen.getByTestId("preview-group-templatePaused"));
    expect(within(screen.getByTestId("preview-slot-templatePaused-1")).getByTestId("slot-status")).toHaveTextContent("Disabled");
    fireEvent.click(screen.getByTestId("fallback-step-templatePaused-2"));
    const slot = screen.getByTestId("preview-slot-templatePaused-2");
    expect(within(slot).getByTestId("slot-status")).toHaveTextContent("Active");
    expect(within(slot).getByTestId("slot-first-sent")).toHaveTextContent("12:40 PM");
    expect(within(slot).getByTestId("retry-total-re-attempted")).toHaveTextContent("330");
    expect(within(slot).getByTestId("retry-total-delivered")).toHaveTextContent("231");
  });

  test("follow-up tabs show their condition; SMS has no read count and no smart retry", () => {
    fireEvent.click(screen.getByTestId("preview-step-followup-1"));
    expect(screen.getByTestId("step-condition")).toHaveTextContent("6 hr after · Primary broadcast failed");
    expect(screen.getByTestId("step-condition")).toHaveTextContent("Smart retry on");
    expect(screen.queryByTestId("preview-group-primary")).not.toBeInTheDocument();

    fireEvent.click(screen.getByTestId("preview-step-followup-2"));
    expect(screen.getByTestId("step-condition")).toHaveTextContent("Smart retry off");
    expect(screen.getByTestId("cat-sms-read")).toHaveTextContent("—");
    expect(screen.queryByTestId("slot-retry-table")).not.toBeInTheDocument();
  });
});

describe("BF sale broadcast", () => {
  const bf = BROADCASTS.find((b) => b.id === "271652");

  test("data: max-price primary (paused) + 1 auto-duplicate pausing fallback; follow-up 2 hr after failure with 3 different pausing fallbacks", () => {
    const [primary, fu] = bf.sequence;
    expect(bf.sequence).toHaveLength(2);
    expect(primary.groups.map((g) => [g.id, g.slots.length])).toEqual([["primary", 1], ["templatePaused", 1]]);
    expect(fu.condition).toBe("2 hr after · Primary broadcast failed");
    expect(fu.smartRetry).toBe(true);
    const fbs = fu.groups[1].slots;
    expect(new Set(fbs.map((f) => f.name)).size).toBe(3);
    expect([fu.groups[0].slots[0], ...fbs].map((sl) => [sl.status, !!sl.firstSentAt])).toEqual([
      ["disabled", true], ["disabled", true], ["active", true], ["active", false],
    ]);
    // only Marketing ran, so no false Utility → Marketing change
    expect(bf.templates.map((t) => t.category)).toEqual(["marketing"]);
    bf.sequence.flatMap((s) => s.groups.flatMap((g) => g.slots)).forEach((sl) =>
      ["sent", "delivered", "read", "clicked"].forEach((k) =>
        expect(sl.attempts.reduce((t, a) => t + a[k], 0)).toBe(Object.values(sl.byCategory).reduce((t, v) => t + v[k], 0))));
  });

  test("UI: primary is paused with a max price; the pausing fallback is the same template with opt-out button + footer", () => {
    render(<MessagePreviewSequence sequence={bf.sequence} />);
    let slot = screen.getByTestId("preview-slot-primary-1");
    expect(within(slot).getByTestId("slot-status")).toHaveTextContent("Paused");
    expect(within(slot).getByTestId("slot-max-price")).toHaveTextContent("Max ₹1.00");
    expect(within(slot).getByTestId("slot-max-price-note")).toHaveTextContent("average of ₹0.82");
    expect(within(slot).getByTestId("slot-preview-image")).toBeInTheDocument();
    expect(within(slot).getByTestId("cat-marketing-sent")).toHaveTextContent("52,400");
    expect(within(slot).getByTestId("retry-total-re-attempted")).toHaveTextContent("3,500");
    expect(within(slot).getByTestId("retry-total-delivered")).toHaveTextContent("1,816");
    const primaryBody = within(slot).getByTestId("slot-preview").textContent;

    fireEvent.click(screen.getByTestId("preview-group-templatePaused"));
    slot = screen.getByTestId("preview-slot-templatePaused-1");
    expect(within(slot).getByTestId("slot-auto-duplicate")).toBeInTheDocument();
    expect(within(slot).getByTestId("slot-first-sent")).toHaveTextContent("07:25 PM");
    const preview = within(slot).getByTestId("slot-preview");
    expect(preview).toHaveTextContent("Reply STOP to opt out");
    expect(preview).toHaveTextContent("Reply stop to unsubscribe");
    expect(preview.textContent.startsWith(primaryBody.replace(/now.*$/, "").slice(0, 40))).toBe(true);
    expect(within(slot).getByTestId("slot-retry-table")).toBeInTheDocument();
  });

  test("UI: follow-up main template disabled, Fallback 2 active, Fallback 3 not used", () => {
    render(<MessagePreviewSequence sequence={bf.sequence} />);
    fireEvent.click(screen.getByTestId("preview-step-followup-1"));
    expect(screen.getByTestId("preview-group-primary")).toHaveTextContent("Main template");
    expect(within(screen.getByTestId("preview-slot-primary-1")).getByTestId("slot-status")).toHaveTextContent("Disabled");
    fireEvent.click(screen.getByTestId("preview-group-templatePaused"));
    expect(screen.getByTestId("fallback-step-templatePaused-3")).toHaveTextContent("not run");
    fireEvent.click(screen.getByTestId("fallback-step-templatePaused-2"));
    expect(within(screen.getByTestId("preview-slot-templatePaused-2")).getByTestId("slot-status")).toHaveTextContent("Active");
    fireEvent.click(screen.getByTestId("fallback-step-templatePaused-3"));
    expect(within(screen.getByTestId("preview-slot-templatePaused-3")).getByTestId("slot-not-run")).toBeInTheDocument();
  });
});

describe("ofd low-balance broadcast", () => {
  const lb = BROADCASTS.find((b) => b.id === "271671");
  const slots = (step) => step.groups.flatMap((g) => g.slots);

  test("data: primary template active (re-categorised) → category Fallback 1 stopped on low balance; pausing never ran; follow-ups cut short", () => {
    expect(lb.status).toBe("paused");
    expect(lb.stoppedReason).toBe("Low wallet balance");
    const [primary, fu1, fu2] = lb.sequence;
    const [main] = primary.groups[0].slots;
    expect(main.status).toBe("active");
    expect(main.byCategory.marketing.sent).toBeGreaterThan(1000);
    const [cat1, cat2] = primary.groups[1].slots;
    expect([cat1.status, !!cat1.stopped, cat1.firstSentAt != null]).toEqual(["active", true, true]);
    expect(cat2.firstSentAt).toBeNull();
    primary.groups[2].slots.forEach((sl) => { expect(sl.firstSentAt).toBeNull(); expect(sl.attempts).toEqual([]); });
    expect(fu1.groups[0].slots[0].stopped.unsent).toBe(1208);
    expect(fu1.groups[0].slots[0].attempts).toHaveLength(2);
    expect(fu2.groups[0].slots[0].firstSentAt).toBeNull();
    lb.sequence.flatMap(slots).forEach((sl) =>
      ["sent", "delivered", "read", "clicked"].forEach((k) =>
        expect(sl.attempts.reduce((t, a) => t + a[k], 0)).toBe(Object.values(sl.byCategory).reduce((t, v) => t + v[k], 0))));
  });

  test("UI: stopped chips, banner on Fallback 1, pausing fallbacks empty, follow-ups stopped", () => {
    render(<MessagePreviewSequence sequence={lb.sequence} />);
    expect(screen.getByTestId("step-stopped")).toHaveTextContent("Stopped 11:20 AM · low balance");
    expect(within(screen.getByTestId("preview-slot-primary-1")).getByTestId("slot-status")).toHaveTextContent("Active");

    fireEvent.click(screen.getByTestId("preview-group-categoryChange"));
    expect(screen.getByTestId("fallback-step-categoryChange-1")).toHaveTextContent("stopped");
    const cat1 = screen.getByTestId("preview-slot-categoryChange-1");
    expect(within(cat1).getByTestId("slot-status")).toHaveTextContent("Active");
    expect(within(cat1).getByTestId("slot-stopped")).toHaveTextContent("Stopped at 11:20 AM: wallet balance too low. 9,200 messages not sent.");

    fireEvent.click(screen.getByTestId("preview-group-templatePaused"));
    expect(within(screen.getByTestId("preview-slot-templatePaused-1")).getByTestId("slot-not-run")).toBeInTheDocument();

    fireEvent.click(screen.getByTestId("preview-step-followup-1"));
    expect(screen.getByTestId("slot-stopped")).toHaveTextContent("1,208 messages not sent");
    expect(screen.getByTestId("slot-retry-table")).toBeInTheDocument();

    fireEvent.click(screen.getByTestId("preview-step-followup-2"));
    expect(screen.getByTestId("slot-stopped")).toHaveTextContent("Didn't start at 04:05 PM");
    expect(screen.getByTestId("slot-not-run")).toHaveTextContent("the step stopped before this template could run");
  });
});

describe("continuous navigation in the analytics preview", () => {
  test("‹ › walk Primary → category change fallbacks → template pausing fallbacks and back; swipe does the same", () => {
    render(<MessagePreviewSequence sequence={ofd.sequence} />);
    const selected = () => ["primary", "categoryChange", "templatePaused"].find((g) => screen.getByTestId(`preview-group-${g}`).getAttribute("aria-selected") === "true");
    expect(screen.getByTestId("sequence-prev")).toBeDisabled();
    expect(screen.getByTestId("sequence-label")).toHaveTextContent(/^Primary$/);

    const seen = [];
    for (let k = 0; k < 5; k += 1) {
      seen.push(`${selected()}:${screen.getByTestId("sequence-label").textContent}`);
      if (k < 4) fireEvent.click(screen.getByTestId("sequence-next"));
    }
    expect(seen).toEqual([
      "primary:Primary",
      "categoryChange:Fallback 1 · 1 of 2",
      "categoryChange:Fallback 2 · 2 of 2",
      "templatePaused:Fallback 1 · 1 of 2",
      "templatePaused:Fallback 2 · 2 of 2",
    ]);
    expect(screen.getByTestId("sequence-next")).toBeDisabled();
    expect(screen.getByTestId("preview-slot-templatePaused-2")).toBeInTheDocument();

    // swipe right on the card goes back across the type boundary
    const track = screen.getByTestId("preview-swipe-track");
    const swipe = (from, to) => {
      fireEvent.touchStart(track, { touches: [{ clientX: from }] });
      fireEvent.touchMove(track, { touches: [{ clientX: to }] });
      fireEvent.touchEnd(track, { changedTouches: [{ clientX: to }] });
    };
    swipe(100, 200);
    swipe(100, 200);
    expect(selected()).toBe("categoryChange");
    expect(screen.getByTestId("preview-slot-categoryChange-2")).toBeInTheDocument();
    fireEvent.keyDown(screen.getByTestId("preview-swipe-area"), { key: "ArrowLeft" });
    fireEvent.keyDown(screen.getByTestId("preview-swipe-area"), { key: "ArrowLeft" });
    expect(screen.getByTestId("preview-slot-primary-1")).toBeInTheDocument();
  });
});
