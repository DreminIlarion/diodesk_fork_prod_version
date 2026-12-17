import { STATUS_OPTIONS, ROLE_OPTIONS } from './config';

export type ProjectStatus = typeof STATUS_OPTIONS[number]['value'];

export type ProjectRole = typeof ROLE_OPTIONS[number]['value'];
