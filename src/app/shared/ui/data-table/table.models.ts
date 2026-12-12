export type TableMode = 'client' | 'server';
export type SortDirection = 'asc' | 'desc';

export interface TableColumn<T> {
  /** Unique column id. Also the default property read from the row and the cell-template key. */
  readonly key: string;
  readonly header: string;
  /** Accessor for nested/computed values (used for display, client search and client sort). */
  readonly value?: (row: T) => unknown;
  readonly sortable?: boolean;
  /** Field name sent to the API in server mode (defaults to key). */
  readonly sortKey?: string;
  /** Include in client-side search (default true). */
  readonly searchable?: boolean;
  readonly align?: 'start' | 'center' | 'end';
  readonly width?: string;
  /** Hide on small screens. */
  readonly hideBelow?: 'sm' | 'md' | 'lg';
}

export interface TableSort {
  readonly key: string;
  readonly direction: SortDirection;
}

/** Emitted by (queryChange) whenever search, sort, page or page size changes. pageIndex is 0-based. */
export interface TableQuery {
  readonly pageIndex: number;
  readonly pageSize: number;
  readonly search: string;
  readonly sort: TableSort | null;
}

export interface CellContext<T> {
  readonly $implicit: T;
  readonly row: T;
  readonly value: unknown;
  readonly index: number;
}
