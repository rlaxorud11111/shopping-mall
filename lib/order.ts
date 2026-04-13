import { getSupabaseClient } from "@/lib/supabase";

export type UserOrder = {
  id: string;
  orderNumber: string;
  totalPrice: number;
  status: string;
  createdAt: string;
};

export type UserOrderItem = {
  id: string;
  productId: string;
  productName: string;
  quantity: number;
  unitPrice: number;
  optionValue: string;
};

export type UserOrderDetail = UserOrder & {
  recipientName: string | null;
  recipientPhone: string | null;
  shippingAddress: string | null;
  paymentMethod: string | null;
  items: UserOrderItem[];
};

export type OrderCheckoutInfo = {
  recipientName?: string;
  recipientPhone?: string;
  shippingAddress?: string;
  paymentMethod?: string;
};

type CartRow = {
  product_id: string;
  quantity: number;
  option_value: string;
  products:
    | {
        price: number;
      }
    | {
        price: number;
      }[]
    | null;
};

const ORDER_STATUS_LABEL_MAP: Record<string, string> = {
  pending: "결제대기",
  paid: "결제완료",
  preparing: "상품준비중",
  shipping: "배송중",
  delivered: "배송완료",
  cancelled: "주문취소",
};

export function getOrderStatusLabel(status: string) {
  return ORDER_STATUS_LABEL_MAP[status] ?? status;
}

function buildOrderNumber() {
  const random = Math.floor(1000 + Math.random() * 9000);
  return `ORD-${Date.now()}-${random}`;
}

async function resolveUserId() {
  const supabase = getSupabaseClient();
  if (!supabase) return null;

  const { data } = await supabase.auth.getUser();
  return data.user?.id ?? null;
}

export async function createOrderFromCart(checkoutInfo?: OrderCheckoutInfo, selectedItemKeys?: string[]) {
  const supabase = getSupabaseClient();
  const userId = await resolveUserId();

  if (!supabase || !userId) {
    throw new Error("로그인 후 주문이 가능합니다.");
  }

  const { data: cartRows, error: cartError } = await supabase
    .from("cart_items")
    .select("product_id,quantity,option_value,products:product_id(price)")
    .eq("user_id", userId);

  if (cartError) {
    throw new Error(`장바구니 조회 실패: ${cartError.message}`);
  }

  const rows = (cartRows ?? []) as CartRow[];

  if (rows.length === 0) {
    throw new Error("장바구니가 비어 있습니다.");
  }

  const selectedKeySet = new Set(selectedItemKeys ?? []);

  const targetRows = selectedKeySet.size
    ? rows.filter((row) => selectedKeySet.has(`${row.product_id}::${row.option_value}`))
    : rows;

  const normalizedItems = targetRows
    .map((row) => {
      const product = Array.isArray(row.products) ? row.products[0] : row.products;
      if (!product) return null;

      return {
        productId: row.product_id,
        quantity: row.quantity,
        optionValue: row.option_value,
        unitPrice: product.price,
      };
    })
    .filter((item): item is { productId: string; quantity: number; optionValue: string; unitPrice: number } => Boolean(item));

  if (normalizedItems.length === 0) {
    throw new Error("주문 가능한 상품 정보가 없습니다.");
  }

  const totalPrice = normalizedItems.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
  const orderNumber = buildOrderNumber();

  const { data: orderRow, error: orderError } = await supabase
    .from("orders")
    .insert({
      user_id: userId,
      order_number: orderNumber,
      total_price: totalPrice,
      status: "pending",
      recipient_name: checkoutInfo?.recipientName ?? "수령인 미입력",
      recipient_phone: checkoutInfo?.recipientPhone ?? "010-0000-0000",
      shipping_address: checkoutInfo?.shippingAddress ?? "주소 미입력",
      payment_method: checkoutInfo?.paymentMethod ?? "결제수단 미선택",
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

  const removeTargets = normalizedItems.map((item) => ({ productId: item.productId, optionValue: item.optionValue }));

  const removeResults = await Promise.all(
    removeTargets.map((target) =>
      supabase.from("cart_items").delete().eq("user_id", userId).eq("product_id", target.productId).eq("option_value", target.optionValue),
    ),
  );

  const removeError = removeResults.find((result) => result.error)?.error;

  if (removeError) {
    throw new Error(`장바구니 비우기 실패: ${removeError.message}`);
  }

  return {
    orderId: orderRow.id,
    orderNumber: orderRow.order_number,
  };
}

export async function getMyOrders(): Promise<UserOrder[]> {
  const supabase = getSupabaseClient();
  const userId = await resolveUserId();

  if (!supabase || !userId) {
    return [];
  }

  const { data, error } = await supabase
    .from("orders")
    .select("id,order_number,total_price,status,created_at")
    .eq("user_id", userId)
    .order("created_at", { ascending: false });

  if (error) {
    throw new Error(`주문 목록 조회 실패: ${error.message}`);
  }

  return (data ?? []).map((row) => ({
    id: row.id,
    orderNumber: row.order_number,
    totalPrice: row.total_price,
    status: row.status,
    createdAt: row.created_at,
  }));
}

export async function updateMyOrderStatus(orderId: string, status: "paid" | "pending" | "preparing" | "shipping" | "delivered" | "cancelled") {
  const supabase = getSupabaseClient();
  const userId = await resolveUserId();

  if (!supabase || !userId) {
    throw new Error("로그인 후 이용 가능합니다.");
  }

  const { data: orderRow, error: orderError } = await supabase
    .from("orders")
    .select("id")
    .eq("id", orderId)
    .eq("user_id", userId)
    .maybeSingle();

  if (orderError) {
    throw new Error(`주문 상태 변경 전 조회 실패: ${orderError.message}`);
  }

  if (!orderRow) {
    throw new Error("변경 가능한 주문이 없습니다.");
  }

  const { error: updateError } = await supabase.from("orders").update({ status }).eq("id", orderId).eq("user_id", userId);

  if (updateError) {
    throw new Error(`주문 상태 변경 실패: ${updateError.message}`);
  }
}

export async function markMyOrderAsPaid(orderId: string) {
  return updateMyOrderStatus(orderId, "paid");
}

export async function getMyOrderById(orderId: string): Promise<UserOrderDetail | null> {
  const supabase = getSupabaseClient();
  const userId = await resolveUserId();

  if (!supabase || !userId) {
    return null;
  }

  const { data: orderRow, error: orderError } = await supabase
    .from("orders")
    .select("id,order_number,total_price,status,created_at,recipient_name,recipient_phone,shipping_address,payment_method")
    .eq("id", orderId)
    .eq("user_id", userId)
    .maybeSingle();

  if (orderError) {
    throw new Error(`주문 상세 조회 실패: ${orderError.message}`);
  }

  if (!orderRow) {
    return null;
  }

  const { data: itemRows, error: itemError } = await supabase
    .from("order_items")
    .select("id,product_id,quantity,unit_price,option_value,products:product_id(name)")
    .eq("order_id", orderId)
    .order("created_at", { ascending: false });

  if (itemError) {
    throw new Error(`주문 상품 조회 실패: ${itemError.message}`);
  }

  const items: UserOrderItem[] = (itemRows ?? []).map((row) => {
    const rawProduct = Array.isArray(row.products) ? row.products[0] : row.products;

    return {
      id: row.id,
      productId: row.product_id,
      productName: rawProduct?.name ?? "상품명 없음",
      quantity: row.quantity,
      unitPrice: row.unit_price,
      optionValue: row.option_value,
    };
  });

  return {
    id: orderRow.id,
    orderNumber: orderRow.order_number,
    totalPrice: orderRow.total_price,
    status: orderRow.status,
    createdAt: orderRow.created_at,
    recipientName: orderRow.recipient_name,
    recipientPhone: orderRow.recipient_phone,
    shippingAddress: orderRow.shipping_address,
    paymentMethod: orderRow.payment_method,
    items,
  };
}
