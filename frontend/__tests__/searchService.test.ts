import { apiRequest } from '../src/services/api/apiClient';
import {
  searchByCategory,
  searchByCreator,
  searchByName,
} from '../src/services/search/searchService';

jest.mock('../src/services/api/apiClient', () => ({
  apiRequest: jest.fn(),
}));

const mockedApiRequest = jest.mocked(apiRequest);

describe('searchService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockedApiRequest.mockResolvedValue({
      content: [],
      number: 0,
      size: 20,
      totalElements: 0,
      totalPages: 0,
      first: true,
      last: true,
    });
  });

  it('requests a map-name search with paging', async () => {
    await searchByName('운명의 모험', 2);

    expect(mockedApiRequest).toHaveBeenCalledWith(
      '/api/search/name?name=%EC%9A%B4%EB%AA%85%EC%9D%98%20%EB%AA%A8%ED%97%98&page=2&size=20',
      { signal: undefined },
      { authenticated: true },
    );
  });

  it('requests a creator search with paging', async () => {
    await searchByCreator('화이트크림', 2);

    expect(mockedApiRequest).toHaveBeenCalledWith(
      '/api/search/creator?creator=%ED%99%94%EC%9D%B4%ED%8A%B8%ED%81%AC%EB%A6%BC&page=2&size=20',
      { signal: undefined },
      { authenticated: true },
    );
  });

  it('repeats genres so the server can apply AND matching', async () => {
    await searchByCategory(
      {
        difficulty: 'HARD',
        genres: ['PUZZLE', 'STORY'],
      },
      0,
    );

    expect(mockedApiRequest).toHaveBeenCalledWith(
      '/api/search/category?difficulty=HARD&genres=PUZZLE&genres=STORY&page=0&size=20',
      { signal: undefined },
      { authenticated: true },
    );
  });
});
