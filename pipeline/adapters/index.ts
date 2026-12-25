import { aldi } from './aldi';
import { auchan } from './auchan';
import { lidl } from './lidl';
import { pingodoce } from './pingodoce';
import type { Adapter } from './types';

export const ADAPTERS: readonly Adapter[] = [pingodoce, auchan, lidl, aldi];
