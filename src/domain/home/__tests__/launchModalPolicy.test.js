import {
  hasWebLaunchModalContent,
  shouldDisplayWebLaunchModal,
} from "../launchModalPolicy";

describe("launchModalPolicy (web)", () => {
  it("requires enabled status, non-empty content, and positive revision", () => {
    expect(hasWebLaunchModalContent({ title: "  " })).toBe(false);
    expect(
      shouldDisplayWebLaunchModal({
        modal: { enabled: false, title: "A", revision: 1 },
      }),
    ).toBe(false);
    expect(
      shouldDisplayWebLaunchModal({
        modal: { enabled: true, title: "A", revision: 0 },
      }),
    ).toBe(false);
  });

  it("displays once per revision and re-opens cleanly when revision increases", () => {
    const modal = {
      enabled: true,
      title: "Spécial",
      displayFrequency: "once",
      revision: 1,
    };
    expect(shouldDisplayWebLaunchModal({ modal, seenRevision: null })).toBe(
      true,
    );
    expect(shouldDisplayWebLaunchModal({ modal, seenRevision: "1" })).toBe(
      false,
    );
    expect(
      shouldDisplayWebLaunchModal({
        modal: { ...modal, revision: 2 },
        seenRevision: "1",
      }),
    ).toBe(true);
  });

  it("uses session revision in always mode so each new visit opens once", () => {
    const modal = {
      enabled: true,
      subtitle: "Toujours visible",
      displayFrequency: "always",
      revision: 4,
    };
    expect(
      shouldDisplayWebLaunchModal({
        modal,
        seenRevision: "4",
        sessionShownRevision: null,
      }),
    ).toBe(true);
    expect(
      shouldDisplayWebLaunchModal({
        modal,
        seenRevision: "4",
        sessionShownRevision: "4",
      }),
    ).toBe(false);
  });
});
