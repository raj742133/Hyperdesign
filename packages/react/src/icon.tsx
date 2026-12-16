import { createElement } from "react";
import { ICONS, type IconName } from "./icon-data.js";
import { cx } from "./utils.js";

export { ICONS, ICON_NAMES, type IconName } from "./icon-data.js";

export interface IconProps {
  name: IconName;
  /** sm beside labels and captions, md beside body text, lg on its own. */
  size?: "sm" | "md" | "lg";
  /** Only when the icon carries meaning nothing else says. Without it the icon is hidden from screen readers. */
  label?: string;
  className?: string;
}

const SIZE = { sm: "hd-icon-sm", md: "hd-icon-md", lg: "hd-icon-lg" } as const;

/** One icon from the Hyperdesign set. It takes the colour of the text around it. */
export function Icon({ name, size = "md", label, className }: IconProps) {
  const nodes = ICONS[name];
  if (!nodes) throw new Error(`Hyperdesign has no icon named "${name}".`);
  return (
    <svg
      className={cx("hd-icon", SIZE[size], className)}
      viewBox="0 0 24 24"
      focusable="false"
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      {nodes.map(([tag, attrs], i) => createElement(tag, { key: i, ...attrs }))}
    </svg>
  );
}
