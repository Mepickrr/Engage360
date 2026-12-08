import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import VerifyStoreStep from "../VerifyStoreStep";

function setup(props = {}) {
  const onLinked = jest.fn();
  render(<VerifyStoreStep linkedAccount={null} onLinked={onLinked} onChange={jest.fn()} onDone={jest.fn()} {...props} />);
  return { onLinked };
}

const change = (id, value) => fireEvent.change(screen.getByTestId(id), { target: { value } });

describe("VerifyStoreStep", () => {
  it("offers exactly two paths: one account dropdown, or Create new account", () => {
    setup();
    expect(screen.getByTestId("verify-store-picker")).toBeInTheDocument();
    expect(screen.getByTestId("verify-store-create-new")).toBeInTheDocument();
    expect(screen.getByTestId("verify-store-create-cta")).toBeDisabled();
  });

  it("the dropdown lists every account with Domain, CID, Email and Phone columns", () => {
    setup();
    fireEvent.click(screen.getByTestId("verify-store-picker"));
    const menu = screen.getByTestId("verify-store-picker-menu");
    ["Domain", "CID", "Email id", "Phone number"].forEach((h) => expect(menu).toHaveTextContent(h));
    const row = screen.getByTestId("verify-store-option-acc-homeloom");
    expect(row).toHaveTextContent("homeloom-outlet.myshopify.com");
    expect(row).toHaveTextContent("CID-108877");
    expect(row).toHaveTextContent("ops@homeloom.in");
    expect(row).toHaveTextContent("+91 99001 22334");
  });

  it("selecting an account closes the menu, shows it in the field and links it on create", () => {
    const { onLinked } = setup();
    fireEvent.click(screen.getByTestId("verify-store-picker"));
    fireEvent.click(screen.getByTestId("verify-store-option-acc-mystore2"));
    expect(screen.queryByTestId("verify-store-picker-menu")).not.toBeInTheDocument();
    expect(screen.getByTestId("verify-store-picker")).toHaveTextContent("CID-104519");
    expect(screen.getByTestId("verify-store-create-cta")).toHaveTextContent("mystore2.myshopify.com");
    fireEvent.click(screen.getByTestId("verify-store-create-cta"));
    expect(onLinked).toHaveBeenCalledWith(
      expect.objectContaining({ domain: "mystore2.myshopify.com", cid: "CID-104519", isNew: false })
    );
  });

  it("Create new account swaps the dropdown for a form, and can go back", () => {
    setup();
    fireEvent.click(screen.getByTestId("verify-store-create-new"));
    expect(screen.getByTestId("verify-store-new-form")).toBeInTheDocument();
    expect(screen.queryByTestId("verify-store-picker")).not.toBeInTheDocument();
    fireEvent.click(screen.getByTestId("verify-store-back-to-list"));
    expect(screen.getByTestId("verify-store-picker")).toBeInTheDocument();
  });

  it("creates a new account only once domain, email and phone are valid", () => {
    const { onLinked } = setup();
    fireEvent.click(screen.getByTestId("verify-store-create-new"));
    change("verify-store-new-domain", "bad-url");
    change("verify-store-new-email", "me@fresh.in");
    change("verify-store-new-phone", "+91 90000 11111");
    expect(screen.getByTestId("verify-store-new-cta")).toBeDisabled();
    change("verify-store-new-domain", "fresh.myshopify.com");
    fireEvent.click(screen.getByTestId("verify-store-new-cta"));
    expect(onLinked).toHaveBeenCalledWith(
      expect.objectContaining({ domain: "fresh.myshopify.com", phone: "+91 90000 11111", isNew: true })
    );
  });

  it("shows the confirmation with the linked account details", () => {
    setup({
      linkedAccount: {
        domain: "mystore1.myshopify.com",
        cid: "CID-104382",
        email: "hello@mystore.in",
        phone: "+91 98765 43210",
        engageAccountId: "ENG-123456",
        isNew: false,
      },
    });
    expect(screen.getByTestId("verify-store-confirmed-domain")).toHaveTextContent("mystore1.myshopify.com");
    expect(screen.getByTestId("verify-store-confirmed-cid")).toHaveTextContent("CID-104382");
    expect(screen.getByTestId("verify-store-confirmed-engage-id")).toHaveTextContent("ENG-123456");
  });
});
