import { paginate } from "./pagination";

const items = Array.from({ length: 56 }, (_, index) => index + 1);

test("returns the expected first, middle, and final slices", () => {
  expect(paginate(items, 1, 25)).toMatchObject({ pageCount: 3, currentPage: 1, startIndex: 0, endIndex: 25 });
  expect(paginate(items, 2, 25).rows).toEqual(items.slice(25, 50));
  expect(paginate(items, 3, 25)).toMatchObject({ currentPage: 3, startIndex: 50, endIndex: 56, rows: [51, 52, 53, 54, 55, 56] });
});

test("clamps out-of-range pages and handles empty or invalid input", () => {
  expect(paginate(items, 99, 25)).toMatchObject({ pageCount: 3, currentPage: 3, rows: [51, 52, 53, 54, 55, 56] });
  expect(paginate([], 4, 25)).toMatchObject({ pageCount: 1, currentPage: 1, startIndex: 0, endIndex: 0, rows: [] });
  expect(paginate(items, 0, 0)).toMatchObject({ pageCount: 56, currentPage: 1, endIndex: 1, rows: [1] });
});
