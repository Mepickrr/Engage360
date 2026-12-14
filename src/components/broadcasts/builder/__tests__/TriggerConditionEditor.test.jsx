import React from "react";
import { render, screen } from "@testing-library/react";
import TriggerConditionEditor from "../TriggerConditionEditor";
import { useBroadcastBuilderStore } from "@/store/broadcastBuilderStore";

beforeEach(() => useBroadcastBuilderStore.getState().reset());

test("first follow-up says 'Primary'; every later follow-up says 'Reference'", () => {
  const s = useBroadcastBuilderStore.getState();
  s.addPrimaryStep("whatsapp");
  s.addFollowupStep("whatsapp");
  s.addFollowupStep("whatsapp");
  const [, first, second] = useBroadcastBuilderStore.getState().sequence;

  const { unmount } = render(<TriggerConditionEditor step={first} />);
  expect(screen.getByTestId("trigger-condition-editor")).toHaveTextContent("All Primary broadcast");
  expect(screen.getByTestId("trigger-condition-editor")).toHaveTextContent("Primary broadcast viewed, but CTA not clicked");
  expect(screen.getByTestId("trigger-condition-editor")).not.toHaveTextContent("Reference broadcast");
  unmount();

  render(<TriggerConditionEditor step={second} />);
  const editor = screen.getByTestId("trigger-condition-editor");
  ["All Reference broadcast", "Reference broadcast failed", "Reference broadcast received, but not viewed",
    "Reference broadcast viewed, but CTA not clicked", "Reference broadcast clicked, but not ordered", "Reference broadcast ordered",
  ].forEach((label) => expect(editor).toHaveTextContent(label));
  expect(editor).not.toHaveTextContent("Primary broadcast");
});
