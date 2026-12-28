import { CurrencyPipe } from '@angular/common';
import { Component, computed, input, signal } from '@angular/core';
import { ShareSlice } from '../../models/report.model';

// One part of the whole, with everything the template needs to draw it.
interface ShareRow {
  label: string;
  amount: number;
  percent: number;
  colour: string; // a CSS colour, e.g. "var(--series-1)"
  dashLength: number; // how much of the ring this slice covers
  dashStart: number; // where on the ring it starts
}

// The ring is a circle with this radius, drawn in a 100 x 100 picture.
const RING_RADIUS = 40;
const RING_LENGTH = 2 * Math.PI * RING_RADIUS;

// A small empty gap between slices, in picture units (about 2 pixels).
const GAP_BETWEEN_SLICES = 1.25;

// A donut chart: how one whole (like the sales) splits into a few parts.
// Hover or tap a slice to see its share in the middle. The list next to it has all the numbers.
@Component({
  selector: 'app-share-chart',
  imports: [CurrencyPipe],
  templateUrl: './share-chart.html',
})
export class ShareChart {
  readonly title = input.required<string>();
  readonly slices = input.required<ShareSlice[]>();

  protected readonly ringLength = RING_LENGTH;
  protected readonly ringRadius = RING_RADIUS;

  // The row being hovered or tapped (by its position in the list), or null.
  protected readonly hoveredIndex = signal<number | null>(null);

  protected readonly total = computed(() => {
    return this.slices().reduce((sum, slice) => sum + slice.amount, 0);
  });

  protected readonly rows = computed<ShareRow[]>(() => {
    const total = this.total();
    const visibleSlices = this.slices().filter((slice) => slice.amount > 0);
    const gap = visibleSlices.length > 1 ? GAP_BETWEEN_SLICES : 0;

    let usedLength = 0;
    return this.slices().map((slice) => {
      const share = total > 0 ? slice.amount / total : 0;
      const sliceLength = share * RING_LENGTH;
      const row: ShareRow = {
        label: slice.label,
        amount: slice.amount,
        percent: Math.round(share * 100),
        colour:
          slice.colourSlot === 0 ? 'var(--series-other)' : `var(--series-${slice.colourSlot})`,
        dashLength: Math.max(sliceLength - gap, 0),
        dashStart: usedLength,
      };
      usedLength += sliceLength;
      return row;
    });
  });

  // What the middle of the ring shows: the hovered slice's share, or the total.
  protected readonly hoveredRow = computed(() => {
    const index = this.hoveredIndex();
    return index === null ? null : this.rows()[index];
  });

  // Called when a slice or a list row is hovered or tapped.
  protected onHover(index: number | null): void {
    this.hoveredIndex.set(index);
  }
}
