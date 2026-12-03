export type EntityType = string
export type Source = 'model' | 'validator'

export interface Span {
  start: number
  end: number
  type: EntityType
  value: string
  source: Source
  score: number
  rule?: string
}

export interface ModelToken {
  entity: string
  score: number
  index: number
  word: string
}

export const TAGS: Record<string, string> = {
  PERSON: 'PERSON',
  ORGANIZATION: 'ORG',
  LOCATION: 'LOCATION',
  EMAIL_ADDRESS: 'EMAIL',
  PHONE_NUMBER: 'PHONE',
  CREDIT_CARD: 'CARD',
  IBAN_CODE: 'IBAN',
  IP_ADDRESS: 'IP',
  SECRET: 'SECRET',
  URL: 'URL',
  US_SSN: 'SSN',
  US_PASSPORT: 'PASSPORT',
  US_DRIVER_LICENSE: 'LICENSE',
  US_BANK_NUMBER: 'BANK',
  US_ITIN: 'ITIN',
  US_LICENSE_PLATE: 'PLATE',
  PASSWORD: 'PASSWORD',
  MAC_ADDRESS: 'MAC',
  IMEI: 'IMEI',
  COORDINATE: 'COORD',
  FINANCIAL: 'FINANCIAL',
  AGE: 'AGE',
  NRP: 'NRP',
}

export function tagFor(type: string): string {
  return TAGS[type] ?? type
}

export const IGNORED_MODEL_TYPES: string[] = ['DATE_TIME', 'TITLE']
