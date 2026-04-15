import { toPriceLabel } from "@/lib/products";
import { assertStockAvailable } from "@/lib/stock";
import { getSupabaseClient } from "@/lib/supabase";

export type CartItem = {
  cartItemId?: string;
  id: string;
  name: string;
  brand: string;
  price: number;
  priceLabel: string;
  image?: string;
  option: string;
  quantity: number;
  isSoldOut?: boolean;
  availableQuantity?: number;
};

type CartItemRow = {
  id: string;
  product_id: string;
  quantity: number;
  option_value: string;
  products:
    | {
        id: string;
        name: string;
        brand: string;
        price: number;
        image_url: string | null;
      }
    | {
        id: string;
        name: string;
        brand: string;
        price: number;
        image_url: string | null;
      }[]
    | null;
};

const CART_STORAGE_KEY = "shoping_cart_items";

function isBrowser() {
  return typeof window !== "undefined";
}

export function getLocalCartItems(): CartItem[] {
  if (!isBrowser()) return [];

  const stored = window.localStorage.getItem(CART_STORAGE_KEY);
  if (!stored) return [];

  try {
    const parsed = JSON.parse(stored) as CartItem[];
    if (!Array.isArray(parsed)) return [];
    return parsed;
  } catch {
    return [];
  }
}

function setLocalCartItems(items: CartItem[]) {
  if (!isBrowser()) return;
  window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
}

function clearLocalCartItems() {
  if (!isBrowser()) return;
  window.localStorage.removeItem(CART_STORAGE_KEY);
}

function upsertLocalCartItem(nextItem: CartItem) {
  const items = getLocalCartItems();
  const index = items.findIndex((item) => item.id === nextItem.id && item.option === nextItem.option);

  if (index >= 0) {
    items[index] = {
      ...items[index],
      quantity: items[index].quantity + nextItem.quantity,
    };
  } else {
    items.push(nextItem);
  }

  setLocalCartItems(items);
  return items;
}

async function resolveUserId() {
  const supabase = getSupabaseClient();
  if (!supabase) return null;

  const { data } = await supabase.auth.getUser();
  return data.user?.id ?? null;
}

function mapCartRowsToItems(rows: CartItemRow[]): CartItem[] {
  const mapped: CartItem[] = [];

  for (const row of rows) {
    const rawProduct = Array.isArray(row.products) ? row.products[0] : row.products;
    if (!rawProduct) continue;

    mapped.push({
      cartItemId: row.id,
      id: rawProduct.id,
      name: rawProduct.name,
      brand: rawProduct.brand,
      price: rawProduct.price,
      priceLabel: toPriceLabel(rawProduct.price),
      image: rawProduct.image_url ?? undefined,
      option: row.option_value,
      quantity: row.quantity,
      isSoldOut: false,
      availableQuantity: undefined,
    });
  }

  return mapped;
}

async function applyCartStockStates(items: CartItem[]) {
  const supabase = getSupabaseClient();
  if (!supabase || items.length === 0) return items;

  const productIds = Array.from(new Set(items.map((item) => item.id)));

  const [productStocksResult, optionStocksResult] = await Promise.all([
    supabase.from("product_stocks").select("product_id,stock_quantity,is_sold_out").in("product_id", productIds),
    supabase.from("product_option_stocks").select("product_id,option_value,stock_quantity,is_sold_out").in("product_id", productIds),
  ]);

  const productStockRows = productStocksResult.error ? [] : productStocksResult.data ?? [];
  const optionStockRows = optionStocksResult.error ? [] : optionStocksResult.data ?? [];

  const productStockMap = new Map(productStockRows.map((row) => [row.product_id, row]));
  const optionStockMap = new Map(optionStockRows.map((row) => [`${row.product_id}::${row.option_value}`, row]));
  const optionProductSet = new Set(optionStockRows.map((row) => row.product_id));

  return items.map((item) => {
    const optionKey = `${item.id}::${item.option}`;
    const optionRow = optionStockMap.get(optionKey);

    if (optionRow) {
      const availableQuantity = typeof optionRow.stock_quantity === "number" ? optionRow.stock_quantity : 0;
      const isSoldOut = optionRow.is_sold_out === true || availableQuantity <= 0;

      return {
        ...item,
        isSoldOut,
        availableQuantity,
      };
    }

    if (optionProductSet.has(item.id)) {
      return {
        ...item,
        isSoldOut: true,
        availableQuantity: 0,
      };
    }

    const productRow = productStockMap.get(item.id);
    const availableQuantity = typeof productRow?.stock_quantity === "number" ? productRow.stock_quantity : 0;
    const isSoldOut = productRow?.is_sold_out === true || availableQuantity <= 0;

    return {
      ...item,
      isSoldOut,
      availableQuantity,
    };
  });
}

async function getSupabaseCartItems(userId: string) {
  const supabase = getSupabaseClient();
  if (!supabase) return [];

  const { data, error } = await supabase
    .from("cart_items")
    .select("id,product_id,quantity,option_value,products:product_id(id,name,brand,price,image_url)")
    .eq("user_id", userId)
    .order("created_at", { ascending: false });

  if (error) {
    throw new Error(`Failed to load cart items: ${error.message}`);
  }

  const mapped = mapCartRowsToItems((data ?? []) as CartItemRow[]);
  return applyCartStockStates(mapped);
}

export async function migrateLocalCartToSupabase() {
  const localItems = getLocalCartItems();
  if (localItems.length === 0) return;

  const supabase = getSupabaseClient();
  const userId = await resolveUserId();

  if (!supabase || !userId) return;

  const { data: existingRows, error: existingError } = await supabase
    .from("cart_items")
    .select("id,product_id,quantity,option_value")
    .eq("user_id", userId);

  if (existingError) {
    throw new Error(`Failed to migrate cart: ${existingError.message}`);
  }

  for (const item of localItems) {
    const matched = (existingRows ?? []).find((row) => row.product_id === item.id && row.option_value === item.option);

    if (matched) {
      const { error: updateError } = await supabase
        .from("cart_items")
        .update({ quantity: matched.quantity + item.quantity })
        .eq("id", matched.id);

      if (updateError) {
        throw new Error(`Failed to migrate cart item: ${updateError.message}`);
      }
    } else {
      const { error: insertError } = await supabase.from("cart_items").insert({
        user_id: userId,
        product_id: item.id,
        quantity: item.quantity,
        option_value: item.option,
      });

      if (insertError) {
        throw new Error(`Failed to migrate cart item: ${insertError.message}`);
      }
    }
  }

  clearLocalCartItems();
}

export async function getCartItems(): Promise<CartItem[]> {
  const userId = await resolveUserId();
  if (!userId) return getLocalCartItems();

  return getSupabaseCartItems(userId);
}

export async function addCartItem(nextItem: CartItem): Promise<CartItem[]> {
  const supabase = getSupabaseClient();
  const userId = await resolveUserId();

  if (!supabase || !userId) {
    return upsertLocalCartItem(nextItem);
  }

  const { data: existingRow, error: existingError } = await supabase
    .from("cart_items")
    .select("id,quantity")
    .eq("user_id", userId)
    .eq("product_id", nextItem.id)
    .eq("option_value", nextItem.option)
    .maybeSingle();

  if (existingError) {
    throw new Error(`Failed to add cart item: ${existingError.message}`);
  }

  if (existingRow) {
    const nextQuantity = existingRow.quantity + nextItem.quantity;
    await assertStockAvailable(supabase, nextItem.id, nextItem.option, nextQuantity);

    const { error: updateError } = await supabase.from("cart_items").update({ quantity: nextQuantity }).eq("id", existingRow.id);

    if (updateError) {
      throw new Error(`Failed to update cart item: ${updateError.message}`);
    }
  } else {
    await assertStockAvailable(supabase, nextItem.id, nextItem.option, nextItem.quantity);

    const { error: insertError } = await supabase.from("cart_items").insert({
      user_id: userId,
      product_id: nextItem.id,
      quantity: nextItem.quantity,
      option_value: nextItem.option,
    });

    if (insertError) {
      throw new Error(`Failed to insert cart item: ${insertError.message}`);
    }
  }

  return getSupabaseCartItems(userId);
}

export async function updateCartItemQuantity(id: string, option: string, quantity: number): Promise<CartItem[]> {
  const supabase = getSupabaseClient();
  const userId = await resolveUserId();

  if (!supabase || !userId) {
    const items = getLocalCartItems().map((item) => {
      if (item.id === id && item.option === option) {
        return { ...item, quantity: Math.max(1, quantity) };
      }

      return item;
    });

    setLocalCartItems(items);
    return items;
  }

  const { data: matched, error: matchedError } = await supabase
    .from("cart_items")
    .select("id")
    .eq("user_id", userId)
    .eq("product_id", id)
    .eq("option_value", option)
    .maybeSingle();

  if (matchedError) {
    throw new Error(`Failed to update cart item: ${matchedError.message}`);
  }

  if (matched) {
    const nextQuantity = Math.max(1, quantity);
    await assertStockAvailable(supabase, id, option, nextQuantity);

    const { error: updateError } = await supabase.from("cart_items").update({ quantity: nextQuantity }).eq("id", matched.id);

    if (updateError) {
      throw new Error(`Failed to update cart item: ${updateError.message}`);
    }
  }

  return getSupabaseCartItems(userId);
}

export async function removeCartItem(id: string, option: string): Promise<CartItem[]> {
  const supabase = getSupabaseClient();
  const userId = await resolveUserId();

  if (!supabase || !userId) {
    const items = getLocalCartItems().filter((item) => !(item.id === id && item.option === option));
    setLocalCartItems(items);
    return items;
  }

  const { error: deleteError } = await supabase
    .from("cart_items")
    .delete()
    .eq("user_id", userId)
    .eq("product_id", id)
    .eq("option_value", option);

  if (deleteError) {
    throw new Error(`Failed to delete cart item: ${deleteError.message}`);
  }

  return getSupabaseCartItems(userId);
}

export function calculateCartTotal(items: CartItem[]) {
  return items.reduce((sum, item) => sum + item.price * item.quantity, 0);
}
