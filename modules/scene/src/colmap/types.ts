// loaders.gl
// SPDX-License-Identifier: MIT
// SPDX-FileCopyrightText: Copyright (c) vis.gl contributors

/** COLMAP reserves uint64(-1) for an image observation without a triangulated point. */
export const COLMAP_INVALID_POINT3D_ID = 0xffffffffffffffffn;

/** Calibration shared by registered images. Parameters retain COLMAP model order. */
export type COLMAPCamera = {
  /** Original uint32 identifier. */
  id: number;
  /** Numeric COLMAP camera model identifier. */
  modelId: number;
  /** COLMAP model name. */
  model: string;
  /** Image width in pixels. */
  width: number;
  /** Image height in pixels. */
  height: number;
  /** Intrinsics and distortion coefficients in source order. */
  parameters: number[];
};

/** Registered image; world-to-camera pose maps X to R(quaternion) X + translation. */
export type COLMAPImage = {
  /** Original uint32 identifier. */
  id: number;
  /** Identifier of the shared calibration. */
  cameraId: number;
  /** UTF-8 image path relative to the capture image directory. */
  name: string;
  /** Hamilton WXYZ. */
  quaternion: [number, number, number, number];
  /** World-to-camera translation in reconstruction units. */
  translation: [number, number, number];
  /** Interleaved pixel coordinates indexed by point2D index. */
  imagePoints: Float64Array;
  /** One source ID per observation, or COLMAP_INVALID_POINT3D_ID. */
  point3DIds: BigUint64Array;
};

/** Sparse world point and its source observation track. */
export type COLMAPPoint3D = {
  /** Original uint64 point identifier. */
  id: bigint;
  /** World-space XYZ. */
  position: [number, number, number];
  /** RGB color in the 0–255 range. */
  color: [number, number, number];
  /** Stored mean reprojection error in pixels. */
  error: number;
  /** Interleaved (image ID, point2D index) pairs. */
  track: Uint32Array;
};

/** Maps keyed by original (possibly sparse) identifiers. */
export type COLMAPSparseModel = {
  /** Calibration by camera ID. */
  cameras: Map<number, COLMAPCamera>;
  /** Registered images by image ID. */
  images: Map<number, COLMAPImage>;
  /** Triangulated points by their original IDs. */
  points3D: Map<bigint, COLMAPPoint3D>;
};
