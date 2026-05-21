/**
 * FolderTileShape
 *
 * Renders a real folder silhouette as an SVG background behind folder tile content.
 * Shape: rectangular body with a rounded tab cut into the top-left corner — like
 * a physical file folder or macOS Finder folder.
 *
 * Usage:
 *   <FolderTileShape size={TILE_SIZE} fillColor={pastelFill} borderColor={pastelBorder} />
 *
 * Drop it as the first child inside the TouchableOpacity that currently renders
 * the folder tile (position: absolute, inset 0), then remove overflow:"hidden" and
 * borderRadius from the tile style when rendering folder cells so the SVG shape
 * provides the clip/outline instead.
 */

import React from "react";
import Svg, { Path } from "react-native-svg";

interface Props {
  size: number;
  fillColor: string;
  borderColor: string;
  borderWidth?: number;
}

export function FolderTileShape({
  size,
  fillColor,
  borderColor,
  borderWidth = 1.5,
}: Props) {
  const w = size;
  const h = size;

  // Tab proportions
  const tabW = w * 0.44;   // tab is ~44% of width
  const tabH = h * 0.11;   // tab height ~11% of tile height (≈10–12 pt on typical tile)
  const tabR = 6;           // corner radius of the tab top corners
  const bodyR = 14;         // corner radius of the body (matches Radius.tile feel, slightly smaller)

  /**
   * Clockwise path starting from the top-left corner of the tab:
   *
   *  ╭──────────╮
   *  │   TAB    │
   *  │          ╰────────────────────╮
   *  │                               │
   *  │            BODY               │
   *  │                               │
   *  ╰───────────────────────────────╯
   *
   * Tab left edge is flush with the tile's left edge (x=0).
   * bodyR applies to the four corners of the body rectangle.
   * tabR applies only to the two TOP corners of the tab.
   */
  const d = [
    // ── Tab top edge ────────────────────────────────────────
    `M ${tabR} 0`,                               // start after tab top-left curve
    `L ${tabW - tabR} 0`,                        // tab top edge rightward
    `Q ${tabW} 0 ${tabW} ${tabR}`,               // tab top-right curve
    `L ${tabW} ${tabH}`,                         // tab right side down to body
    // ── Body top edge (right portion) ───────────────────────
    `L ${w - bodyR} ${tabH}`,                    // body top edge to body top-right curve
    `Q ${w} ${tabH} ${w} ${tabH + bodyR}`,       // body top-right curve
    // ── Body right edge ─────────────────────────────────────
    `L ${w} ${h - bodyR}`,                       // body right edge down
    `Q ${w} ${h} ${w - bodyR} ${h}`,             // body bottom-right curve
    // ── Body bottom edge ────────────────────────────────────
    `L ${bodyR} ${h}`,                           // body bottom edge left
    `Q 0 ${h} 0 ${h - bodyR}`,                  // body bottom-left curve
    // ── Body left edge ──────────────────────────────────────
    `L 0 ${tabR}`,                               // body left edge up (through tabH, straight to tabR)
    // ── Tab top-left curve back to start ────────────────────
    `Q 0 0 ${tabR} 0`,                           // tab top-left curve
    `Z`,
  ].join(" ");

  return (
    <Svg
      width={w}
      height={h}
      style={{ position: "absolute", top: 0, left: 0 }}
    >
      <Path
        d={d}
        fill={fillColor}
        stroke={borderColor}
        strokeWidth={borderWidth}
      />
    </Svg>
  );
}
