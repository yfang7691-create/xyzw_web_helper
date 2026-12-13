import assert from "node:assert/strict";
import test from "node:test";
import {
  getGoodsBasePrice,
  getGoodsFinalPrice,
} from "../src/utils/shopGoodsPrice.js";
import {
  clearShopPlan,
  loadShopPlan,
  planGoodsIds,
  saveShopPlan,
} from "../src/utils/shopPlan.js";

test("shop limits and purchases remain scoped to each account", (t) => {
  const previous = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
  const data = new Map();
  Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    value: {
      getItem: (key) => data.get(key),
      setItem: (key, value) => data.set(key, value),
      removeItem: (key) => data.delete(key),
    },
  });
  t.after(() => {
    if (previous) Object.defineProperty(globalThis, "localStorage", previous);
    else Reflect.deleteProperty(globalThis, "localStorage");
  });
  saveShopPlan("a", { items: { 10: 99.8, 2: 55, 7: -1 }, maxRefresh: 19 });
  saveShopPlan("b", { items: { 3: 9 }, maxRefresh: -5 });
  assert.deepEqual(loadShopPlan("a"), {
    items: { 10: 100, 2: 55 },
    maxRefresh: 15,
  });
  assert.deepEqual(planGoodsIds(loadShopPlan("a")), [2, 10]);
  clearShopPlan("a");
  assert.deepEqual(loadShopPlan("a").items, {});
  assert.deepEqual(loadShopPlan("b"), { items: { 3: 9 }, maxRefresh: 0 });
});

test("shop rounds fractional discounts and refuses unknown goods", () => {
  const base = getGoodsBasePrice(1);
  assert.ok(base > 0);
  assert.equal(
    getGoodsFinalPrice(1, 0.30000001192092896),
    Math.round(base * 0.3),
  );
  assert.equal(getGoodsFinalPrice(1, 0), base);
  assert.equal(getGoodsFinalPrice(99999, 0.5), null);
});
