import React from "react";
import { render, screen } from "@testing-library/react";
import { TooltipProvider } from "@/components/ui/tooltip";
import VersionBadge, { versionInfo } from "../VersionBadge";

const env = {
  REACT_APP_VERSION: "1.2.0",
  REACT_APP_COMMIT: "e7900dd",
  REACT_APP_COMMIT_DATE: "2026-12-15T17:05:43+05:30",
  REACT_APP_COMMIT_SUBJECT: "dec15",
  REACT_APP_COMMIT_DIRTY: "true",
  REACT_APP_BUILD_TIME: "2026-12-15T12:00:00Z",
};

describe("VersionBadge", () => {
  test("shows the live version and commit (with * for uncommitted changes)", () => {
    render(<TooltipProvider><VersionBadge env={env} /></TooltipProvider>);
    expect(screen.getByTestId("version-badge")).toHaveTextContent("v1.2.0e7900dd*");
  });

  test("details carry version, commit, date, message and the dirty flag; falls back without git", () => {
    const v = versionInfo(env);
    expect(v).toMatchObject({ version: "1.2.0", commit: "e7900dd", subject: "dec15", dirty: true });
    expect(v.commitDate).toMatch(/15 Dec 2026/);
    expect(versionInfo({})).toMatchObject({ version: "dev", commit: "", dirty: false, commitDate: "" });
  });
});
