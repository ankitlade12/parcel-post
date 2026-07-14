/** Typed API client. Thin: one generic request helper + one function per endpoint,
 * all shapes imported from the shared contract. */

import type {
  ApiError,
  DeleteDataResponse,
  GatherRequest,
  GatherResponse,
  NotificationsResponse,
  OpenResponse,
  ReactRequest,
  ReactResponse,
  RemoveWallResponse,
  ReportWallResponse,
  ShareWallResponse,
  ReportRequest,
  ReportResponse,
  SendRequest,
  SendResponse,
  ShelfResponse,
  StateResponse,
  WallResponse,
} from '../../shared/types';
import { api } from '../../shared/types';

export class ApiClientError extends Error {
  readonly code: ApiError['code'];
  readonly httpStatus: number;

  constructor(code: ApiError['code'], message: string, httpStatus: number) {
    super(message);
    this.name = 'ApiClientError';
    this.code = code;
    this.httpStatus = httpStatus;
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let res: Response;
  try {
    res = await fetch(path, {
      headers: { 'Content-Type': 'application/json' },
      ...init,
    });
  } catch {
    throw new ApiClientError('internal', 'The mail truck lost signal. Check your connection?', 0);
  }
  if (!res.ok) {
    let parsed: Partial<ApiError> = {};
    try {
      parsed = (await res.json()) as Partial<ApiError>;
    } catch {
      // non-JSON error body — fall through to defaults
    }
    throw new ApiClientError(
      parsed.code ?? (res.status === 401 ? 'unauthenticated' : 'internal'),
      parsed.message ?? 'Something went sideways at the sorting office.',
      res.status
    );
  }
  return (await res.json()) as T;
}

const post = <T>(path: string, body: unknown): Promise<T> =>
  request<T>(path, { method: 'POST', body: JSON.stringify(body) });

export const client = {
  state: () => request<StateResponse>(api.state),
  open: (giftId: string) => post<OpenResponse>(api.open, { giftId }),
  react: (body: ReactRequest) => post<ReactResponse>(api.react, body),
  shareWall: (giftId: string) => post<ShareWallResponse>(api.shareWall, { giftId }),
  removeWall: (giftId: string) => post<RemoveWallResponse>(api.removeWall, { giftId }),
  reportWall: (giftId: string, reason: 'inappropriate' | 'spam' | 'other') =>
    post<ReportWallResponse>(api.reportWall, { giftId, reason }),
  gather: (body: GatherRequest) => post<GatherResponse>(api.gather, body),
  send: (body: SendRequest) => post<SendResponse>(api.send, body),
  report: (body: ReportRequest) => post<ReportResponse>(api.report, body),
  wall: () => request<WallResponse>(api.wall),
  shelf: () => request<ShelfResponse>(api.shelf),
  notifications: (optIn: boolean) => post<NotificationsResponse>(api.notifications, { optIn }),
  deleteData: () => post<DeleteDataResponse>(api.deleteData, {}),
};
