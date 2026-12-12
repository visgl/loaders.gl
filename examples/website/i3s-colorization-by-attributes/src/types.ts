/** RGBA values passed to the I3S color ramp. */
export type Color = [number, number, number, number];

export type ColorsByAttribute = {
  attributeName: string;
  minValue: number;
  maxValue: number;
  minColor: Color;
  maxColor: Color;
  mode: string;
};

export type AttributeData = {
  name?: string;
  min: number;
  max: number;
};
