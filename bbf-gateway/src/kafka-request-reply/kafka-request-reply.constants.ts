export const KAFKA_REQUEST_REPLY_OPTIONS = Symbol(
  'KAFKA_REQUEST_REPLY_OPTIONS',
);
export const KAFKA_REQUEST_REPLY_CLIENT = Symbol('KAFKA_REQUEST_REPLY_CLIENT');

export interface KafkaRequestReplyModuleOptions {
  clientId: string;
  brokers: string[];
  groupId: string;
  requestTopics: string[];
  defaultTimeoutMs?: number;
}