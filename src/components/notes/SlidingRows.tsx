"use client";
import { Component, createRef } from "react";
import { Flip, gsap, MOTION_OK } from "@/lib/gsap";

type Props = { children: React.ReactNode };

/** Search results rearrange: the notes that stay slide to their new place. Each row carries data-flip-id.
 *  A class, because only getSnapshotBeforeUpdate can measure right before React changes the page. */
export class SlidingRows extends Component<Props> {
  private root = createRef<HTMLDivElement>();

  private rows() {
    return gsap.utils.toArray<HTMLElement>("[data-flip-id]", this.root.current);
  }

  getSnapshotBeforeUpdate(): Flip.FlipState | null {
    const rows = this.rows();
    if (rows.length === 0 || !window.matchMedia(MOTION_OK).matches) return null;
    const before = Flip.getState(rows);
    // Measured mid-slide first, then finished, so fast typing continues from what is on screen.
    Flip.killFlipsOf(rows);
    return before;
  }

  componentDidUpdate(_props: Props, _state: unknown, before: Flip.FlipState | null) {
    if (before) Flip.from(before, { targets: this.rows(), duration: 0.5, ease: "power3.inOut" });
  }

  render() {
    return <div ref={this.root}>{this.props.children}</div>;
  }
}
