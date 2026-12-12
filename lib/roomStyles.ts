import { RoomThemeKey } from "@/types";

/**
 * Class bundles for each room. Classes must stay as literal strings (not
 * string-templated) so Tailwind's content scanner can find them.
 * The two rooms differ by fill, not by hue: 601 outlined, 605 solid.
 */
export type RoomStyle = {
  badgeBg: string; // room-number tag (e.g. "601")
  chipBg: string; // a room's block inside a sheet
  text: string; // room name and number
  dot: string; // usage-bar fill
  ring: string; // selected/active border
};

const ROOM_STYLES: Record<RoomThemeKey, RoomStyle> = {
  accent: {
    badgeBg: "room-tag room-tag--open",
    chipBg: "border-t border-rule",
    text: "text-ink",
    dot: "bar bar--open",
    ring: "border-ink",
  },
  primary: {
    badgeBg: "room-tag room-tag--solid",
    chipBg: "border-t border-rule",
    text: "text-ink",
    dot: "bar",
    ring: "border-ink",
  },
};

export const getRoomStyle = (theme: RoomThemeKey): RoomStyle => ROOM_STYLES[theme];
