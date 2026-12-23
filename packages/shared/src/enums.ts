export enum AgentType {
  /** Talks to the merchant and saves the policy. */
  Merchant = "merchant",
  /** Writes test returns from the merchant's words. */
  Verifier = "verifier",
}

export enum MessageRole {
  System = "system",
  User = "user",
  Assistant = "assistant",
  Tool = "tool",
}

export enum Resolution {
  Refund = "refund",
  StoreCredit = "store_credit",
  Exchange = "exchange",
}

export enum ReturnStatus {
  Requested = "requested",
  Approved = "approved",
  Rejected = "rejected",
  InTransit = "in_transit",
  Delivered = "delivered",
  Refunded = "refunded",
}
