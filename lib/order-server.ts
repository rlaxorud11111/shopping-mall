import "server-only";

import { consumeStock, getAvailableStockSnapshot, restoreConsumedStocks } from "@/lib/stock";
import { createServiceRoleSupabaseClient } from "@/lib/supabase-admin";
import { createServerSupabaseClient } from "@/lib/supabase-server";

export type CheckoutOrderItem = {
  productId: string;
  productName: string;
  optionValue: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
};

export type CheckoutSummary = {
  items: CheckoutOrderItem[];
  totalPrice: number;
};

function toItemKey(productId: string, optionValue: string) {
  return `${productId}::${optionValue}`;
}

export function parseSelectedItemKeys(raw: string | undefined) {
  if (!raw) return [] as string[];

  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [] as string[];

    return parsed
      .filter((value): value is string => typeof value === "string" && value.includes("::"))
      .map((value) => value.trim())
      .filter((value) => value.length > 0);
  } catch {
    return [] as string[];
  }
}

export async function getCheckoutSummaryBySelectedKeys(selectedItemKeys: string[]): Promise<CheckoutSummary> {
  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    throw new Error("주문 정보를 조회할 수 없습니다.");
  }

  const stockClient = createServiceRoleSupabaseClient();

  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) {
    throw new Error("로그인 후 주문이 가능합니다.");
  }

  const uniqueKeys = Array.from(new Set(selectedItemKeys));

  if (uniqueKeys.length === 0) {
    return {
      items: [],
      totalPrice: 0,
    };
  }

  const { data: cartRows, error: cartError } = await supabase
    .from("cart_items")
    .select("product_id,quantity,option_value,products:product_id(name,price)")
    .eq("user_id", user.id);

  if (cartError) {
    throw new Error(`장바구니 조회 실패: ${cartError.message}`);
  }

  const selectedSet = new Set(uniqueKeys);

  const items = (cartRows ?? [])
    .filter((row) => selectedSet.has(toItemKey(row.product_id, row.option_value)))
    .map((row) => {
      const rawProduct = Array.isArray(row.products) ? row.products[0] : row.products;
      if (!rawProduct) return null;

      const unitPrice = rawProduct.price ?? 0;
      const quantity = row.quantity ?? 0;

      return {
        productId: row.product_id,
        productName: rawProduct.name ?? "상품명 없음",
        optionValue: row.option_value,
        quantity,
        unitPrice,
        lineTotal: unitPrice * quantity,
      };
    })
    .filter((item): item is CheckoutOrderItem => Boolean(item));

  for (const item of items) {
    const snapshot = await getAvailableStockSnapshot(stockClient, item.productId, item.optionValue);

    if (snapshot.managed) {
      if (snapshot.isSoldOut || snapshot.availableQuantity <= 0) {
        throw new Error(`품절 상품이 포함되어 있습니다: ${item.productName} (${item.optionValue})`);
      }

      if (snapshot.availableQuantity < item.quantity) {
        throw new Error(`재고 부족: ${item.productName} (${item.optionValue}) - 남은 수량 ${snapshot.availableQuantity}개`);
      }
    }
  }

  const totalPrice = items.reduce((sum, item) => sum + item.lineTotal, 0);

  return {
    items,
    totalPrice,
  };
}

export async function createOrderFromSelectedItemsServer(
  selectedItemKeys: string[],
  checkoutInfo: {
    recipientName: string;
    recipientPhone: string;
    shippingAddress: string;
    paymentMethod: string;
  },
) {
  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    throw new Error("주문 생성이 불가능합니다.");
  }

  const stockClient = createServiceRoleSupabaseClient();

  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) {
    throw new Error("로그인 후 주문이 가능합니다.");
  }

  const uniqueKeys = Array.from(new Set(selectedItemKeys));

  if (uniqueKeys.length === 0) {
    throw new Error("선택한 상품이 없습니다.");
  }

  const { data: cartRows, error: cartError } = await supabase
    .from("cart_items")
    .select("product_id,quantity,option_value,products:product_id(price)")
    .eq("user_id", user.id);

  if (cartError) {
    throw new Error(`장바구니 조회 실패: ${cartError.message}`);
  }

  const selectedSet = new Set(uniqueKeys);

  const normalizedItems = (cartRows ?? [])
    .filter((row) => selectedSet.has(toItemKey(row.product_id, row.option_value)))
    .map((row) => {
      const rawProduct = Array.isArray(row.products) ? row.products[0] : row.products;
      if (!rawProduct) return null;

      return {
        productId: row.product_id,
        quantity: Math.max(1, row.quantity ?? 1),
        optionValue: row.option_value,
        unitPrice: rawProduct.price ?? 0,
      };
    })
    .filter((item): item is { productId: string; quantity: number; optionValue: string; unitPrice: number } => Boolean(item));

  if (normalizedItems.length === 0) {
    throw new Error("선택한 상품 정보를 확인할 수 없습니다.");
  }

  const totalPrice = normalizedItems.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
  const orderNumber = `ORD-${Date.now()}-${Math.floor(1000 + Math.random() * 9000)}`;

  const consumedStocks: Array<{ source: "product" | "option"; productId: string; optionValue: string; quantity: number }> = [];

  try {
    for (const item of normalizedItems) {
      const consumed = await consumeStock(stockClient, item.productId, item.optionValue, item.quantity);
      if (consumed) {
        consumedStocks.push(consumed);
      }
    }

    const { data: orderRow, error: orderError } = await supabase
      .from("orders")
      .insert({
        user_id: user.id,
        order_number: orderNumber,
        total_price: totalPrice,
        status: "pending",
        recipient_name: checkoutInfo.recipientName || "수령인 미입력",
        recipient_phone: checkoutInfo.recipientPhone || "010-0000-0000",
        shipping_address: checkoutInfo.shippingAddress || "주소 미입력",
        payment_method: checkoutInfo.paymentMethod || "결제수단 미선택",
      })
      .select("id,order_number")
      .single();

    if (orderError || !orderRow) {
      throw new Error(`주문 생성 실패: ${orderError?.message ?? "unknown error"}`);
    }

    const { error: orderItemsError } = await supabase.from("order_items").insert(
      normalizedItems.map((item) => ({
        order_id: orderRow.id,
        product_id: item.productId,
        quantity: item.quantity,
        unit_price: item.unitPrice,
        option_value: item.optionValue,
      })),
    );

    if (orderItemsError) {
      throw new Error(`주문 상세 저장 실패: ${orderItemsError.message}`);
    }

    for (const item of normalizedItems) {
      const { error: removeError } = await supabase
        .from("cart_items")
        .delete()
        .eq("user_id", user.id)
        .eq("product_id", item.productId)
        .eq("option_value", item.optionValue);

      if (removeError) {
        throw new Error(`장바구니 반영 실패: ${removeError.message}`);
      }
    }

    return {
      orderId: orderRow.id,
      orderNumber: orderRow.order_number,
    };
  } catch (error) {
    if (consumedStocks.length > 0) {
      await restoreConsumedStocks(stockClient, consumedStocks);
    }

    throw error;
  }
}
