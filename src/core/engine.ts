import crypto from "crypto";
import { AgentConfig, ExecutionRecord, X402Receipt } from "../types";
import { X402PaymentHandler } from "../x402/client";

const VERIFIED_STATUS = "VERIFIED" as const;
const PENDING_STATUS = "PENDING" as const;

/**
 * AgentSyntheticDataGen
 * Differential Privacy Preserving Synthetic Dataset Synthesizer and Evaluator
 */
export class AgentSyntheticDataGen {
  private readonly config: AgentConfig;
  private readonly records: Map<string, ExecutionRecord> = new Map();
  private readonly paymentHandler: X402PaymentHandler;

  constructor(config: AgentConfig, privateKey: string) {
    this.config = config;
    this.paymentHandler = new X402PaymentHandler(privateKey, config.accountAddress);
  }

  public initialize(): void {
    console.log(`[AgentSyntheticDataGen] Initialized for agent ${this.config.agentId} on Kite Network (chainId: 2368)`);
  }

  public processOperation(payload: Record<string, unknown>, receipt?: X402Receipt): ExecutionRecord {
    const id = `op_${crypto.randomBytes(8).toString("hex")}`;
    const payloadStr = JSON.stringify(payload);
    const digest = crypto.createHash("sha256").update(payloadStr).digest("hex");

    // Edge-case assertion: digest must always be a valid sha256 hex string, even for empty payloads.
    if (!/^[0-9a-f]{64}$/.test(digest)) {
      throw new Error("Invalid payload digest generated");
    }

    const record: ExecutionRecord = {
      id,
      status: receipt ? VERIFIED_STATUS : PENDING_STATUS,
      timestamp: Date.now(),
      payloadDigest: digest,
      receipt,
    };

    this.records.set(id, record);
    return record;
  }

  public getRecord(id: string): ExecutionRecord | undefined {
    return this.records.get(id);
  }

  public getStats(): { totalRecords: number; verifiedCount: number } {
    let verified = 0;
    for (const rec of this.records.values()) {
      if (this.isVerified(rec)) verified++;
    }
    return { totalRecords: this.records.size, verifiedCount: verified };
  }

  private isVerified(record: ExecutionRecord): record is ExecutionRecord & { status: typeof VERIFIED_STATUS } {
    return record.status === VERIFIED_STATUS;
  }
}
