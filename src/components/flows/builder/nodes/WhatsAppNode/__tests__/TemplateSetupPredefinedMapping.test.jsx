import React from "react";
import { render, screen } from "@testing-library/react";
import TemplateSetupView from "../TemplateSetupView";

const base = { name: "t", header: { type: "none" }, buttons: [] };
const setup = (template, saved = null) =>
  render(<TemplateSetupView template={{ ...base, ...template }} saved={saved} onBack={() => {}} onClose={() => {}} onConfirm={() => {}} />);

describe("variable mapping starts from the template's predefined mapping", () => {
  test("flow-style variableMap", () => {
    setup({ body: "Hi {{$1}}", variableMap: { $1: ["customer.firstName"] } });
    expect(screen.getByLabelText("Attribute for $1")).toHaveValue("customer.firstName");
  });

  test("Templates-page variables map keeps attribute and fallback (top level and under preview)", () => {
    setup({ body: "Hi {{$1}}, {{$2}}", variables: { $1: { attribute: "customer.firstName", fallback: "there" }, $2: { attribute: "store.name" } } });
    expect(screen.getByLabelText("Attribute for $1")).toHaveValue("customer.firstName");
    expect(screen.getByLabelText("Fallback for $1")).toHaveValue("there");
    expect(screen.getByLabelText("Attribute for $2")).toHaveValue("store.name");
  });

  test("mapping under preview", () => {
    setup({ body: "Hi {{$1}}", preview: { variables: { $1: { attribute: "product.name", fallback: "it" } } } });
    expect(screen.getByLabelText("Attribute for $1")).toHaveValue("product.name");
    expect(screen.getByLabelText("Fallback for $1")).toHaveValue("it");
  });

  test("an attribute outside the list is kept as a custom value, not dropped", () => {
    setup({ body: "Hi {{$1}}", variableMap: { $1: ["event.abandonedcheckout.product_name"] } });
    expect(screen.getByLabelText("Attribute for $1")).toHaveValue("__custom");
    expect(screen.getByLabelText("Custom value for $1")).toHaveValue("event.abandonedcheckout.product_name");
  });

  test("a saved mapping still wins over the predefined one", () => {
    setup({ body: "Hi {{$1}}", variableMap: { $1: ["customer.firstName"] } }, { variables: { $1: { attribute: "customer.lastName", custom: "", fallback: "" } } });
    expect(screen.getByLabelText("Attribute for $1")).toHaveValue("customer.lastName");
  });
});
