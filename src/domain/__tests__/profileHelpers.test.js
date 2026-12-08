import {
  buildUpdateProfilePayload,
  formatDobForInput,
  getUserInitial,
  validateProfileForm,
} from "@/domain/profile/profileHelpers";

describe("profileHelpers", () => {
  test("getUserInitial handles phone-only accounts without crashing", () => {
    expect(getUserInitial(null)).toBe("A");
    expect(getUserInitial({ phone_number: "+18195550112" })).toBe("A");
    expect(getUserInitial({ email: undefined, name: "Phone Only" })).toBe("P");
    expect(
      getUserInitial({ email: "  courteau@example.com", name: "Test" }),
    ).toBe("C");
  });

  test("formatDobForInput safely parses ISO dates and ignores invalid values", () => {
    expect(formatDobForInput("1995-11-20T12:00:00.000Z")).toBe("1995-11-20");
    expect(formatDobForInput(new Date("2000-01-05T12:00:00Z"))).toBe(
      "2000-01-05",
    );
    expect(formatDobForInput(null)).toBe("");
    expect(formatDobForInput("not-a-date")).toBe("");
  });

  test("validateProfileForm allows saving without dob or editable phone", () => {
    expect(
      validateProfileForm({
        name: "Jean Courteau",
        email: "jean@courteau.ca",
        dob: "",
      }),
    ).toEqual({});

    expect(
      validateProfileForm({ name: " ", email: "invalid", dob: "2099-01-01" }),
    ).toEqual({
      name: "Le nom est requis.",
      email: "Format d'email invalide.",
      dob: "La date de naissance ne peut pas être dans le futur.",
    });
  });

  test("buildUpdateProfilePayload includes date_of_birth only when provided", () => {
    expect(
      buildUpdateProfilePayload({
        name: " Jean ",
        email: " jean@courteau.ca ",
        dob: "",
      }),
    ).toEqual({
      name: "Jean",
      email: "jean@courteau.ca",
    });

    expect(
      buildUpdateProfilePayload({
        name: "Jean",
        email: "jean@courteau.ca",
        dob: "1995-11-20",
      }),
    ).toEqual({
      name: "Jean",
      email: "jean@courteau.ca",
      date_of_birth: "1995-11-20",
    });
  });
});
