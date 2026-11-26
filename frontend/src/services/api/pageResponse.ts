/** 서버의 페이지 응답(Spring Page) 형태. 페이지를 이어 불러오는 목록에서 공통으로 쓴다. */
export type PageResponse<T> = {
  content: T[];
  number: number;
  size: number;
  totalElements: number;
  totalPages: number;
  first: boolean;
  last: boolean;
};
