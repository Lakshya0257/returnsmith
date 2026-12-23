export interface OrderLine {
  variantId: string;
  title: string;
  quantity: number;
  /** Price paid per unit, minor units. */
  unitPriceMinor: number;
  /** Total discount on the line, minor units. */
  discountMinor: number;
  tags?: string[];
  collections?: string[];
}
