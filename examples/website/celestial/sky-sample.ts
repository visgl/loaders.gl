// SPDX-License-Identifier: MIT
import type {RecordBatch} from 'apache-arrow';

/** Reservoir of points inside a single east-left tangent-plane footprint. */
export class SkySample {
  /** Bounded angular positions, in degrees. */
  readonly points: [number, number][] = [];
  /** Number of eligible rows before reservoir sampling. */
  private seen = 0;
  /** Number of rows examined, including positions outside the sampled field. */
  private rows = 0;

  /** Only a finished scan with no clipped rows can be reused across arbitrary pans. */
  get includesAllDirections(): boolean {
    return this.rows === this.seen;
  }

  private readonly sine: number;
  private readonly cosine: number;
  private readonly halfWidth: number;

  /** Set the projection center, full horizontal angle, aspect and point budget. */
  constructor(
    private readonly longitude: number,
    latitude: number,
    field: number,
    private readonly aspect: number,
    private readonly capacity: number
  ) {
    this.sine = Math.sin((latitude * Math.PI) / 180);
    this.cosine = Math.cos((latitude * Math.PI) / 180);
    this.halfWidth = Math.tan((field * Math.PI) / 360);
  }

  /** Clip before sampling, giving late batches the same eligibility as early ones. */
  add(batch: RecordBatch) {
    this.rows += batch.numRows;
    const longitudes = batch.getChild('ra')!;
    const latitudes = batch.getChild('dec')!;
    for (let row = 0; row < batch.numRows; row++) {
      const longitude = longitudes.get(row);
      const latitude = latitudes.get(row);
      if (!Number.isFinite(longitude) || !Number.isFinite(latitude)) continue;
      const delta = ((longitude - this.longitude) * Math.PI) / 180;
      const sine = Math.sin((latitude * Math.PI) / 180);
      const cosine = Math.cos((latitude * Math.PI) / 180);
      const along = cosine * Math.cos(delta);
      const depth = this.sine * sine + this.cosine * along;
      if (
        depth <= 0 ||
        Math.abs(cosine * Math.sin(delta)) > this.halfWidth * depth ||
        Math.abs(this.cosine * sine - this.sine * along) > this.halfWidth * this.aspect * depth
      )
        continue;
      const slot =
        this.seen < this.capacity ? this.seen : Math.floor(Math.random() * (this.seen + 1));
      this.seen++;
      if (slot < this.capacity) this.points[slot] = [longitude, latitude];
    }
  }
}
