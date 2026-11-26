import { describe, expect, it } from "vitest";
import {
  canChat,
  canControl,
  isHost,
  type ParticipantPermissions,
  PRIVATE_ROOM_LIMIT,
  refuseJoin,
} from "@/lib/permissions";

function person(
  overrides: Partial<ParticipantPermissions> = {},
): ParticipantPermissions {
  return {
    role: "viewer",
    canControl: true,
    muted: false,
    removed: false,
    ...overrides,
  };
}

describe("canControl", () => {
  const host = person({ role: "host" });

  it("lets the host control in every mode", () => {
    expect(canControl({ controlMode: "everyone" }, host)).toBe(true);
    expect(canControl({ controlMode: "host_only" }, host)).toBe(true);
    expect(canControl({ controlMode: "selected" }, host)).toBe(true);
  });

  it("lets the host control even with their own flag off", () => {
    expect(
      canControl({ controlMode: "host_only" }, person({ role: "host", canControl: false })),
    ).toBe(true);
  });

  it("lets viewers control under 'everyone'", () => {
    expect(canControl({ controlMode: "everyone" }, person())).toBe(true);
  });

  it("refuses every viewer under 'host_only'", () => {
    expect(canControl({ controlMode: "host_only" }, person())).toBe(false);
    expect(
      canControl({ controlMode: "host_only" }, person({ canControl: true })),
    ).toBe(false);
  });

  it("follows the per-person flag under 'selected'", () => {
    expect(
      canControl({ controlMode: "selected" }, person({ canControl: true })),
    ).toBe(true);
    expect(
      canControl({ controlMode: "selected" }, person({ canControl: false })),
    ).toBe(false);
  });

  it("honours the per-person off switch under 'everyone' too", () => {
    expect(
      canControl({ controlMode: "everyone" }, person({ canControl: false })),
    ).toBe(false);
  });

  it("refuses anyone removed, whatever their role", () => {
    expect(
      canControl({ controlMode: "everyone" }, person({ removed: true })),
    ).toBe(false);
    expect(
      canControl({ controlMode: "everyone" }, person({ role: "host", removed: true })),
    ).toBe(false);
  });
});

describe("canChat", () => {
  it("allows anyone who is neither muted nor removed", () => {
    expect(canChat(person())).toBe(true);
  });

  it("refuses the muted", () => {
    expect(canChat(person({ muted: true }))).toBe(false);
  });

  it("refuses the removed", () => {
    expect(canChat(person({ removed: true }))).toBe(false);
  });

  it("still allows someone whose controls are off", () => {
    expect(canChat(person({ canControl: false }))).toBe(true);
  });
});

describe("isHost", () => {
  it("is true only for a present host", () => {
    expect(isHost(person({ role: "host" }))).toBe(true);
    expect(isHost(person())).toBe(false);
    expect(isHost(person({ role: "host", removed: true }))).toBe(false);
  });
});

describe("refuseJoin", () => {
  const open = { status: "lobby" as const, locked: false, activePeople: 3 };

  it("lets a new person into an open room", () => {
    expect(refuseJoin(open)).toBeUndefined();
  });

  it("refuses an ended room", () => {
    expect(refuseJoin({ ...open, status: "ended" })).toBe("ended");
  });

  it("refuses a locked room", () => {
    expect(refuseJoin({ ...open, locked: true })).toBe("locked");
  });

  it("refuses the eleventh person", () => {
    expect(
      refuseJoin({ ...open, activePeople: PRIVATE_ROOM_LIMIT }),
    ).toBe("full");
  });

  it("refuses someone the host removed", () => {
    expect(
      refuseJoin({ ...open, existing: { removed: true } }),
    ).toBe("removed");
  });

  it("refuses a removed person before anything else", () => {
    expect(
      refuseJoin({
        status: "ended",
        locked: true,
        activePeople: 99,
        existing: { removed: true },
      }),
    ).toBe("removed");
  });

  it("lets someone already in the room back into a locked, full room", () => {
    expect(
      refuseJoin({
        ...open,
        locked: true,
        activePeople: PRIVATE_ROOM_LIMIT,
        existing: { removed: false },
      }),
    ).toBeUndefined();
  });

  it("still refuses them if the room has ended", () => {
    expect(
      refuseJoin({ ...open, status: "ended", existing: { removed: false } }),
    ).toBe("ended");
  });
});
