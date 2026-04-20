// SMS provider request model.
export type SmsSendInput = {
  mobile: string;
  templateCode: string;
  params: Record<string, string>;
};

// SMS provider response model.
export type SmsSendResult = {
  success: boolean;
  requestId: string;
};

// Abstract SMS provider interface.
export interface SmsProvider {
  send(input: SmsSendInput): Promise<SmsSendResult>;
}

