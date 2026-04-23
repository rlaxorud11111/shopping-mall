import "server-only";

import { requireAdmin } from "@/lib/auth-admin";
import { createServiceRoleSupabaseClient } from "@/lib/supabase-admin";
import { createServerSupabaseClient } from "@/lib/supabase-server";

type AdminDashboardStats = {
  totalProducts: number;
  totalOrders: number;
  pendingOrders: number;
  totalOrderAmount: number;
};

export type AdminRecentOrder = {
  id: string;
  orderNumber: string;
  status: string;
  totalPrice: number;
  createdAt: string;
};

export type AdminRecentProduct = {
  id: string;
  name: string;
  brand: string;
  price: number;
  createdAt: string;
};

export type AdminProductListItem = {
  id: string;
  name: string;
  brand: string;
  category: string;
  price: number;
  isVisible: boolean;
  createdAt: string;
};

export type AdminProductListFilters = {
  q?: string;
  category?: string;
  visibility?: string;
  sort?: string;
};

export type AdminOrderListItem = {
  id: string;
  orderNumber: string;
  status: string;
  totalPrice: number;
  recipientName: string | null;
  paymentMethod: string | null;
  requestReason: string | null;
  requestedFromStatus: string | null;
  createdAt: string;
};

export type AdminOrderListFilters = {
  q?: string;
  status?: string;
  sort?: string;
};

export type AdminOrderDetailItem = {
  id: string;
  productId: string;
  productName: string;
  quantity: number;
  unitPrice: number;
  optionValue: string;
};

export type AdminMemberListItem = {
  id: string;
  email: string;
  role: "admin" | "seller" | "user";
  displayName: string;
  createdAt: string | null;
  lastSignInAt: string | null;
  totalOrders: number;
  totalOrderAmount: number;
  recentOrderAt: string | null;
};

export type AdminMemberListFilters = {
  q?: string;
  role?: string;
  sort?: string;
};

export type AdminMemberOrderItem = {
  id: string;
  orderNumber: string;
  status: string;
  totalPrice: number;
  createdAt: string;
};

export type AdminReviewListItem = {
  id: string;
  productId: string;
  productName: string;
  userId: string;
  reviewerName: string;
  rating: number;
  content: string;
  imageUrl: string | null;
  hasPhoto: boolean;
  createdAt: string;
  reportCount: number;
  reportStatus: "none" | "pending" | "resolved" | "rejected";
  latestReportReason: string | null;
};

export type AdminReviewListFilters = {
  q?: string;
  type?: string;
  reportStatus?: string;
  sort?: string;
};

export type AdminReviewSummary = {
  totalReviews: number;
  totalPhotoReviews: number;
  pendingReports: number;
};

export type AdminHomeBannerItem = {
  id: string;
  title: string;
  subtitle: string;
  imageUrl: string;
  linkUrl: string | null;
  sortOrder: number;
  isActive: boolean;
  createdAt: string;
};

export type SaveAdminHomeBannerInput = {
  id?: string;
  title: string;
  subtitle: string;
  imageUrl: string;
  linkUrl: string;
  sortOrder: number;
  isActive: boolean;
};

export type AdminInventoryOptionStock = {
  optionValue: string;
  stockQuantity: number;
  isSoldOut: boolean;
  isManualSoldOut: boolean;
  isLowStock: boolean;
};

export type AdminInventoryItem = {
  productId: string;
  productName: string;
  brand: string;
  imageUrl: string | null;
  totalStockQuantity: number;
  isSoldOut: boolean;
  isManualSoldOut: boolean;
  isLowStock: boolean;
  hasOptions: boolean;
  optionStocks: AdminInventoryOptionStock[];
};

export type AdminInventoryFilters = {
  q?: string;
  soldOut?: string;
  lowStock?: string;
  optionsOnly?: string;
};

export type AdminOrderDetail = {
  id: string;
  orderNumber: string;
  status: string;
  totalPrice: number;
  recipientName: string | null;
  recipientPhone: string | null;
  shippingAddress: string | null;
  paymentMethod: string | null;
  requestReason: string | null;
  requestedFromStatus: string | null;
  shippingCarrier: string | null;
  trackingNumber: string | null;
  shippedAt: string | null;
  createdAt: string;
  items: AdminOrderDetailItem[];
};

export type AdminOrderStatusHistoryItem = {
  id: string;
  orderId: string;
  fromStatus: string;
  toStatus: string;
  cancelReason: string | null;
  changedByEmail: string | null;
  createdAt: string;
};

export type AdminProductDetail = {
  id: string;
  name: string;
  brand: string;
  category: string;
  subcategory: string | null;
  price: number;
  salePrice: number | null;
  description: string | null;
  imageUrl: string | null;
  isVisible: boolean;
  createdAt: string;
};

export type UpdateAdminProductInput = {
  name: string;
  brand: string;
  category: string;
  subcategory: string;
  price: number;
  salePrice: number | null;
  description: string;
  imageUrl: string;
  detailImageUrl?: string;
  isVisible: boolean;
};

export type CreateAdminProductInput = UpdateAdminProductInput;

async function getAdminSupabaseClient() {
  await requireAdmin();

  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    throw new Error("Supabase 서버 클라이언트를 생성하지 못했습니다.");
  }

  return supabase;
}

export async function getAdminDashboardStats(): Promise<AdminDashboardStats> {
  const supabase = await getAdminSupabaseClient();

  const [{ count: totalProducts }, { count: totalOrders }, { count: pendingOrders }, { data: allOrders, error: allOrdersError }] = await Promise.all([
    supabase.from("products").select("id", { count: "exact", head: true }),
    supabase.from("orders").select("id", { count: "exact", head: true }),
    supabase.from("orders").select("id", { count: "exact", head: true }).eq("status", "pending"),
    supabase.from("orders").select("total_price"),
  ]);

  if (allOrdersError) {
    throw new Error(`누적 주문 금액 조회 실패: ${allOrdersError.message}`);
  }

  const totalOrderAmount = (allOrders ?? []).reduce((sum, order) => sum + (order.total_price ?? 0), 0);

  return {
    totalProducts: totalProducts ?? 0,
    totalOrders: totalOrders ?? 0,
    pendingOrders: pendingOrders ?? 0,
    totalOrderAmount,
  };
}

export async function getRecentAdminOrders(limit = 5): Promise<AdminRecentOrder[]> {
  const supabase = await getAdminSupabaseClient();

  const { data, error } = await supabase
    .from("orders")
    .select("id,order_number,total_price,status,created_at")
    .order("created_at", { ascending: false })
    .limit(limit);

  if (error) {
    throw new Error(`최근 주문 조회 실패: ${error.message}`);
  }

  return (data ?? []).map((order) => ({
    id: order.id,
    orderNumber: order.order_number,
    status: order.status,
    totalPrice: order.total_price,
    createdAt: order.created_at,
  }));
}

async function listAllAuthUsers() {
  const serviceClient = createServiceRoleSupabaseClient();
  const users: Array<{
    id: string;
    email: string | null;
    created_at: string | null;
    last_sign_in_at: string | null;
    user_metadata?: Record<string, unknown> | null;
  }> = [];

  let page = 1;
  const perPage = 200;

  while (true) {
    const { data, error } = await serviceClient.auth.admin.listUsers({ page, perPage });

    if (error) {
      throw new Error(`회원 목록 조회 실패: ${error.message}`);
    }

    const currentPageUsers = (data.users ?? []).map((user) => ({
      id: user.id,
      email: user.email ?? null,
      created_at: user.created_at ?? null,
      last_sign_in_at: user.last_sign_in_at ?? null,
      user_metadata: user.user_metadata ?? null,
    }));

    users.push(...currentPageUsers);

    if (currentPageUsers.length < perPage) {
      break;
    }

    page += 1;
  }

  return users;
}

async function getProfileMapForAdmin() {
  const supabase = await getAdminSupabaseClient();
  const columnCandidates = ["name", "full_name", "nickname"] as const;

  for (const columnName of columnCandidates) {
    const { data, error } = await supabase.from("profiles").select(`id,role,${columnName}`);

    if (error) {
      const isMissingColumn = error.message.includes("column") && error.message.includes("does not exist");
      if (isMissingColumn || error.message.includes("Could not find the '")) {
        continue;
      }

      throw new Error(`프로필 조회 실패: ${error.message}`);
    }

    const profileMap = new Map<string, { role: string; displayName: string }>();

    for (const row of data ?? []) {
      const profileRow = row as Record<string, unknown>;
      const id = typeof profileRow.id === "string" ? profileRow.id : "";
      if (!id) continue;

      const role = typeof profileRow.role === "string" ? profileRow.role : "user";
      const displayName = typeof profileRow[columnName] === "string" && String(profileRow[columnName]).trim() ? String(profileRow[columnName]) : "회원";
      profileMap.set(id, { role, displayName });
    }

    return profileMap;
  }

  const { data, error } = await supabase.from("profiles").select("id,role");

  if (error) {
    throw new Error(`프로필 조회 실패: ${error.message}`);
  }

  const profileMap = new Map<string, { role: string; displayName: string }>();
  for (const row of data ?? []) {
    profileMap.set(row.id, { role: row.role ?? "user", displayName: "회원" });
  }

  return profileMap;
}

export async function getAdminMembers(filters?: AdminMemberListFilters): Promise<AdminMemberListItem[]> {
  await requireAdmin();

  const [authUsers, profileMap, orders] = await Promise.all([
    listAllAuthUsers(),
    getProfileMapForAdmin(),
    (await getAdminSupabaseClient()).from("orders").select("user_id,total_price,created_at"),
  ]);

  const orderDataResult = orders;

  if (orderDataResult.error) {
    throw new Error(`회원 주문 통계 조회 실패: ${orderDataResult.error.message}`);
  }

  const orderStatsMap = new Map<string, { totalOrders: number; totalOrderAmount: number; recentOrderAt: string | null }>();

  for (const order of orderDataResult.data ?? []) {
    const userId = order.user_id;
    if (!userId) continue;

    const current = orderStatsMap.get(userId) ?? { totalOrders: 0, totalOrderAmount: 0, recentOrderAt: null };

    current.totalOrders += 1;
    current.totalOrderAmount += order.total_price ?? 0;

    if (!current.recentOrderAt || (order.created_at && order.created_at > current.recentOrderAt)) {
      current.recentOrderAt = order.created_at ?? current.recentOrderAt;
    }

    orderStatsMap.set(userId, current);
  }

  const q = filters?.q?.trim().toLowerCase() ?? "";

  let members = authUsers.map((user) => {
    const profile = profileMap.get(user.id);
    const orderStats = orderStatsMap.get(user.id) ?? { totalOrders: 0, totalOrderAmount: 0, recentOrderAt: null };

    const metadataName = typeof user.user_metadata?.name === "string" ? user.user_metadata.name : "";

    return {
      id: user.id,
      email: user.email ?? "(이메일 없음)",
      role: (profile?.role === "admin" || profile?.role === "seller" ? profile.role : "user") as "admin" | "seller" | "user",
      displayName: profile?.displayName || metadataName || "회원",
      createdAt: user.created_at,
      lastSignInAt: user.last_sign_in_at,
      totalOrders: orderStats.totalOrders,
      totalOrderAmount: orderStats.totalOrderAmount,
      recentOrderAt: orderStats.recentOrderAt,
    };
  });

  if (q) {
    members = members.filter((member) => member.email.toLowerCase().includes(q) || member.displayName.toLowerCase().includes(q));
  }

  if (filters?.role === "admin" || filters?.role === "seller" || filters?.role === "user") {
    members = members.filter((member) => member.role === filters.role);
  }

  switch (filters?.sort) {
    case "oldest":
      members.sort((a, b) => (a.createdAt ?? "").localeCompare(b.createdAt ?? ""));
      break;
    case "orders-desc":
      members.sort((a, b) => b.totalOrders - a.totalOrders || (b.createdAt ?? "").localeCompare(a.createdAt ?? ""));
      break;
    case "orders-asc":
      members.sort((a, b) => a.totalOrders - b.totalOrders || (b.createdAt ?? "").localeCompare(a.createdAt ?? ""));
      break;
    case "email-asc":
      members.sort((a, b) => a.email.localeCompare(b.email));
      break;
    case "newest":
    default:
      members.sort((a, b) => (b.createdAt ?? "").localeCompare(a.createdAt ?? ""));
      break;
  }

  return members;
}

export async function getAdminMemberOrders(memberId: string, limit = 20): Promise<AdminMemberOrderItem[]> {
  const supabase = await getAdminSupabaseClient();

  const { data, error } = await supabase
    .from("orders")
    .select("id,order_number,status,total_price,created_at")
    .eq("user_id", memberId)
    .order("created_at", { ascending: false })
    .limit(limit);

  if (error) {
    throw new Error(`회원 주문내역 조회 실패: ${error.message}`);
  }

  return (data ?? []).map((order) => ({
    id: order.id,
    orderNumber: order.order_number,
    status: order.status,
    totalPrice: order.total_price,
    createdAt: order.created_at,
  }));
}

export async function updateAdminMemberRole(memberId: string, role: "admin" | "seller" | "user") {
  await requireAdmin();

  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    throw new Error("Supabase 서버 클라이언트를 생성하지 못했습니다.");
  }

  const { error } = await supabase.from("profiles").upsert({ id: memberId, role }, { onConflict: "id" });

  if (error) {
    throw new Error(`회원 권한 변경 실패: ${error.message}`);
  }
}

export async function forceDeleteAdminMember(memberId: string) {
  await requireAdmin();

  const serviceClient = createServiceRoleSupabaseClient();

  const { error } = await serviceClient.auth.admin.deleteUser(memberId);

  if (error) {
    throw new Error(`회원 강제탈퇴 실패: ${error.message}`);
  }
}

export async function getRecentAdminProducts(limit = 5): Promise<AdminRecentProduct[]> {
  const supabase = await getAdminSupabaseClient();

  const { data, error } = await supabase
    .from("products")
    .select("id,name,brand,price,created_at")
    .order("created_at", { ascending: false })
    .limit(limit);

  if (error) {
    throw new Error(`최근 상품 조회 실패: ${error.message}`);
  }

  return (data ?? []).map((product) => ({
    id: product.id,
    name: product.name,
    brand: product.brand,
    price: product.price,
    createdAt: product.created_at,
  }));
}

export async function getAdminOrders(filters?: AdminOrderListFilters): Promise<AdminOrderListItem[]> {
  const supabase = await getAdminSupabaseClient();

  let query = supabase.from("orders").select("id,order_number,status,total_price,recipient_name,payment_method,request_reason,requested_from_status,created_at");

  if (filters?.q) {
    query = query.ilike("order_number", `%${filters.q}%`);
  }

  if (filters?.status && filters.status !== "all") {
    query = query.eq("status", filters.status);
  }

  switch (filters?.sort) {
    case "oldest":
      query = query.order("created_at", { ascending: true });
      break;
    case "amount-desc":
      query = query.order("total_price", { ascending: false }).order("created_at", { ascending: false });
      break;
    case "amount-asc":
      query = query.order("total_price", { ascending: true }).order("created_at", { ascending: false });
      break;
    case "newest":
    default:
      query = query.order("created_at", { ascending: false });
      break;
  }

  const { data, error } = await query;

  if (error) {
    throw new Error(`주문 목록 조회 실패: ${error.message}`);
  }

  return (data ?? []).map((order) => ({
    id: order.id,
    orderNumber: order.order_number,
    status: order.status,
    totalPrice: order.total_price,
    recipientName: order.recipient_name,
    paymentMethod: order.payment_method,
    requestReason: order.request_reason ?? null,
    requestedFromStatus: order.requested_from_status ?? null,
    createdAt: order.created_at,
  }));
}

export async function getAdminOrderById(id: string): Promise<AdminOrderDetail | null> {
  const supabase = await getAdminSupabaseClient();

  const { data: orderRow, error: orderError } = await supabase
    .from("orders")
    .select("id,order_number,status,total_price,recipient_name,recipient_phone,shipping_address,payment_method,request_reason,requested_from_status,shipping_carrier,tracking_number,shipped_at,created_at")
    .eq("id", id)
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
    .eq("order_id", id)
    .order("created_at", { ascending: false });

  if (itemError) {
    throw new Error(`주문 상품 조회 실패: ${itemError.message}`);
  }

  const items: AdminOrderDetailItem[] = (itemRows ?? []).map((item) => {
    const rawProduct = Array.isArray(item.products) ? item.products[0] : item.products;

    return {
      id: item.id,
      productId: item.product_id,
      productName: rawProduct?.name ?? "상품명 없음",
      quantity: item.quantity,
      unitPrice: item.unit_price,
      optionValue: item.option_value,
    };
  });

  return {
    id: orderRow.id,
    orderNumber: orderRow.order_number,
    status: orderRow.status,
    totalPrice: orderRow.total_price,
    recipientName: orderRow.recipient_name,
    recipientPhone: orderRow.recipient_phone,
    shippingAddress: orderRow.shipping_address,
    paymentMethod: orderRow.payment_method,
    requestReason: orderRow.request_reason ?? null,
    requestedFromStatus: orderRow.requested_from_status ?? null,
    shippingCarrier: orderRow.shipping_carrier ?? null,
    trackingNumber: orderRow.tracking_number ?? null,
    shippedAt: orderRow.shipped_at ?? null,
    createdAt: orderRow.created_at,
    items,
  };
}

export async function getAdminOrderStatusHistory(orderId: string): Promise<AdminOrderStatusHistoryItem[]> {
  const supabase = await getAdminSupabaseClient();

  const { data, error } = await supabase
    .from("order_status_history")
    .select("id,order_id,from_status,to_status,cancel_reason,changed_by_email,created_at")
    .eq("order_id", orderId)
    .order("created_at", { ascending: false });

  if (error) {
    if (error.message.includes('relation "public.order_status_history" does not exist')) {
      return [];
    }

    throw new Error(`주문 상태 변경 이력 조회 실패: ${error.message}`);
  }

  return (data ?? []).map((item) => ({
    id: item.id,
    orderId: item.order_id,
    fromStatus: item.from_status,
    toStatus: item.to_status,
    cancelReason: item.cancel_reason,
    changedByEmail: item.changed_by_email,
    createdAt: item.created_at,
  }));
}

export async function updateAdminOrderStatus(
  orderId: string,
  status:
    | "pending"
    | "paid"
    | "preparing"
    | "shipping"
    | "delivered"
    | "cancel_requested"
    | "cancelled"
    | "refund_requested"
    | "refund_completed"
    | "refund_rejected",
  cancelReason?: string,
) {
  const { user } = await requireAdmin();

  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    throw new Error("Supabase 서버 클라이언트를 생성하지 못했습니다.");
  }

  const { data: currentOrder, error: currentOrderError } = await supabase.from("orders").select("status").eq("id", orderId).maybeSingle();

  if (currentOrderError) {
    throw new Error(`주문 조회 실패: ${currentOrderError.message}`);
  }

  if (!currentOrder) {
    throw new Error("주문을 찾을 수 없습니다.");
  }

  if (currentOrder.status === status) {
    return;
  }

  const normalizedCancelReason = cancelReason?.trim() ? cancelReason.trim() : null;

  const updatePayload: {
    status: string;
    request_reason?: string | null;
    requested_from_status?: string | null;
  } = { status };

  if (status === "cancel_requested" || status === "refund_requested") {
    updatePayload.request_reason = normalizedCancelReason;
    updatePayload.requested_from_status = currentOrder.status;
  } else {
    updatePayload.request_reason = null;
    updatePayload.requested_from_status = null;
  }

  const { error } = await supabase.from("orders").update(updatePayload).eq("id", orderId);

  if (error) {
    throw new Error(`주문 상태 변경 실패: ${error.message}`);
  }

  const { error: historyError } = await supabase.from("order_status_history").insert({
    order_id: orderId,
    from_status: currentOrder.status,
    to_status: status,
    cancel_reason: normalizedCancelReason,
    changed_by_email: user.email ?? null,
  });

  if (historyError && !historyError.message.includes('relation "public.order_status_history" does not exist')) {
    throw new Error(`주문 상태 변경 이력 저장 실패: ${historyError.message}`);
  }
}

export async function updateAdminOrderTracking(orderId: string, shippingCarrier: string, trackingNumber: string) {
  const { user } = await requireAdmin();

  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    throw new Error("Supabase 서버 클라이언트를 생성하지 못했습니다.");
  }

  const normalizedCarrier = shippingCarrier.trim();
  const normalizedTrackingNumber = trackingNumber.trim();

  if (normalizedCarrier.length < 2) {
    throw new Error("택배사명을 2자 이상 입력해주세요.");
  }

  if (normalizedTrackingNumber.length < 4) {
    throw new Error("운송장번호를 4자 이상 입력해주세요.");
  }

  const { data: currentOrder, error: currentOrderError } = await supabase.from("orders").select("status").eq("id", orderId).maybeSingle();

  if (currentOrderError) {
    throw new Error(`주문 조회 실패: ${currentOrderError.message}`);
  }

  if (!currentOrder) {
    throw new Error("주문을 찾을 수 없습니다.");
  }

  if (["cancelled", "refund_completed"].includes(currentOrder.status)) {
    throw new Error("취소/환불 완료 주문에는 운송장을 입력할 수 없습니다.");
  }

  const { error: updateError } = await supabase
    .from("orders")
    .update({
      status: "shipping",
      shipping_carrier: normalizedCarrier,
      tracking_number: normalizedTrackingNumber,
      shipped_at: new Date().toISOString(),
      request_reason: null,
      requested_from_status: null,
    })
    .eq("id", orderId);

  if (updateError) {
    throw new Error(`운송장 정보 저장 실패: ${updateError.message}`);
  }

  if (currentOrder.status !== "shipping") {
    const { error: historyError } = await supabase.from("order_status_history").insert({
      order_id: orderId,
      from_status: currentOrder.status,
      to_status: "shipping",
      cancel_reason: `운송장 등록: ${normalizedCarrier} ${normalizedTrackingNumber}`,
      changed_by_email: user.email ?? null,
    });

    if (historyError && !historyError.message.includes('relation "public.order_status_history" does not exist')) {
      throw new Error(`주문 상태 변경 이력 저장 실패: ${historyError.message}`);
    }
  }
}

function getReviewImageFirstUrl(rawValue: string | null | undefined) {
  if (!rawValue) return null;

  return (
    rawValue
      .split(/[|;,\n]/)
      .map((item) => item.trim())
      .filter(Boolean)[0] ?? null
  );
}

async function getProfileDisplayNameMapByIds(userIds: string[]) {
  if (userIds.length === 0) {
    return new Map<string, string>();
  }

  const supabase = await getAdminSupabaseClient();
  const columnCandidates = ["name", "full_name", "nickname"] as const;

  for (const columnName of columnCandidates) {
    const { data, error } = await supabase.from("profiles").select(`id,${columnName}`).in("id", userIds);

    if (error) {
      const isMissingColumn = error.message.includes("column") && error.message.includes("does not exist");
      if (isMissingColumn || error.message.includes("Could not find the '")) {
        continue;
      }

      throw new Error(`리뷰 작성자 조회 실패: ${error.message}`);
    }

    return new Map(
      (data ?? [])
        .filter((item) => Boolean(item.id))
        .map((item) => {
          const profileRow = item as Record<string, unknown>;
          const displayName = typeof profileRow[columnName] === "string" && String(profileRow[columnName]).trim() ? String(profileRow[columnName]) : "회원";
          return [item.id, displayName];
        }),
    );
  }

  return new Map<string, string>();
}

export async function getAdminReviewSummary(): Promise<AdminReviewSummary> {
  await requireAdmin();
  const serviceClient = createServiceRoleSupabaseClient();

  const [{ count: totalReviews }, { count: totalPhotoReviews }, pendingReportCountResult] = await Promise.all([
    serviceClient.from("product_reviews").select("id", { count: "exact", head: true }),
    serviceClient.from("product_reviews").select("id", { count: "exact", head: true }).not("image_url", "is", null),
    serviceClient.from("product_review_reports").select("id", { count: "exact", head: true }).eq("status", "pending"),
  ]);

  if (pendingReportCountResult.error) {
    const isMissingTable = pendingReportCountResult.error.message.includes("does not exist") || pendingReportCountResult.error.message.includes("Could not find the table");
    if (!isMissingTable) {
      throw new Error(`리뷰 신고 건수 조회 실패: ${pendingReportCountResult.error.message}`);
    }
  }

  return {
    totalReviews: totalReviews ?? 0,
    totalPhotoReviews: totalPhotoReviews ?? 0,
    pendingReports: pendingReportCountResult.count ?? 0,
  };
}

export async function getAdminReviews(filters?: AdminReviewListFilters): Promise<AdminReviewListItem[]> {
  await requireAdmin();
  const serviceClient = createServiceRoleSupabaseClient();

  let query = serviceClient.from("product_reviews").select("id,product_id,user_id,content,rating,image_url,created_at");

  if (filters?.type === "photo") {
    query = query.not("image_url", "is", null);
  }

  if (filters?.type === "text") {
    query = query.is("image_url", null);
  }

  query = query.order("created_at", { ascending: false });

  const { data: reviewRows, error: reviewError } = await query;

  if (reviewError) {
    throw new Error(`리뷰 목록 조회 실패: ${reviewError.message}`);
  }

  const reviews = reviewRows ?? [];

  if (reviews.length === 0) {
    return [];
  }

  const productIds = Array.from(new Set(reviews.map((item) => item.product_id).filter((value): value is string => Boolean(value))));
  const userIds = Array.from(new Set(reviews.map((item) => item.user_id).filter((value): value is string => Boolean(value))));

  const [productResult, displayNameMap, reportResult] = await Promise.all([
    serviceClient.from("products").select("id,name").in("id", productIds),
    getProfileDisplayNameMapByIds(userIds),
    serviceClient.from("product_review_reports").select("id,review_id,status,reason,created_at"),
  ]);

  if (productResult.error) {
    throw new Error(`리뷰 상품 조회 실패: ${productResult.error.message}`);
  }

  const reportRows = reportResult.error
    ? reportResult.error.message.includes("does not exist") || reportResult.error.message.includes("Could not find the table")
      ? []
      : (() => {
          throw new Error(`리뷰 신고 조회 실패: ${reportResult.error.message}`);
        })()
    : (reportResult.data ?? []);

  const productNameMap = new Map((productResult.data ?? []).map((item) => [item.id, item.name]));

  const reportMap = new Map<string, { count: number; latestStatus: "pending" | "resolved" | "rejected"; latestReason: string | null; latestCreatedAt: string }>();

  for (const report of reportRows) {
    if (!report.review_id) continue;

    const current = reportMap.get(report.review_id);
    const status = (report.status === "pending" || report.status === "resolved" || report.status === "rejected" ? report.status : "pending") as
      | "pending"
      | "resolved"
      | "rejected";

    if (!current) {
      reportMap.set(report.review_id, {
        count: 1,
        latestStatus: status,
        latestReason: report.reason ?? null,
        latestCreatedAt: report.created_at ?? "",
      });
      continue;
    }

    const next = {
      ...current,
      count: current.count + 1,
    };

    if ((report.created_at ?? "") > current.latestCreatedAt) {
      next.latestStatus = status;
      next.latestReason = report.reason ?? null;
      next.latestCreatedAt = report.created_at ?? current.latestCreatedAt;
    }

    reportMap.set(report.review_id, next);
  }

  let mapped = reviews.map((review) => {
    const reportInfo = reportMap.get(review.id);
    const imageFirstUrl = getReviewImageFirstUrl(review.image_url);

    return {
      id: review.id,
      productId: review.product_id,
      productName: productNameMap.get(review.product_id) ?? "삭제된 상품",
      userId: review.user_id,
      reviewerName: displayNameMap.get(review.user_id) ?? "회원",
      rating: review.rating,
      content: review.content,
      imageUrl: imageFirstUrl,
      hasPhoto: Boolean(imageFirstUrl),
      createdAt: review.created_at,
      reportCount: reportInfo?.count ?? 0,
      reportStatus: reportInfo?.latestStatus ?? "none",
      latestReportReason: reportInfo?.latestReason ?? null,
    } as AdminReviewListItem;
  });

  const q = filters?.q?.trim().toLowerCase() ?? "";
  if (q) {
    mapped = mapped.filter(
      (item) =>
        item.productName.toLowerCase().includes(q) || item.reviewerName.toLowerCase().includes(q) || item.content.toLowerCase().includes(q),
    );
  }

  if (filters?.reportStatus && filters.reportStatus !== "all") {
    mapped = mapped.filter((item) => item.reportStatus === filters.reportStatus);
  }

  switch (filters?.sort) {
    case "oldest":
      mapped.sort((a, b) => a.createdAt.localeCompare(b.createdAt));
      break;
    case "rating-desc":
      mapped.sort((a, b) => b.rating - a.rating || b.createdAt.localeCompare(a.createdAt));
      break;
    case "rating-asc":
      mapped.sort((a, b) => a.rating - b.rating || b.createdAt.localeCompare(a.createdAt));
      break;
    case "reports-desc":
      mapped.sort((a, b) => b.reportCount - a.reportCount || b.createdAt.localeCompare(a.createdAt));
      break;
    case "newest":
    default:
      mapped.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      break;
  }

  return mapped;
}

export async function deleteAdminReview(reviewId: string) {
  await requireAdmin();
  const serviceClient = createServiceRoleSupabaseClient();

  const { error } = await serviceClient.from("product_reviews").delete().eq("id", reviewId);

  if (error) {
    throw new Error(`리뷰 삭제 실패: ${error.message}`);
  }
}

export async function processAdminReviewReport(reviewId: string, action: "resolved" | "rejected") {
  const { user } = await requireAdmin();
  const serviceClient = createServiceRoleSupabaseClient();

  const { error } = await serviceClient
    .from("product_review_reports")
    .update({
      status: action,
      processed_at: new Date().toISOString(),
      processed_by_email: user.email ?? null,
    })
    .eq("review_id", reviewId)
    .eq("status", "pending");

  if (error) {
    throw new Error(`리뷰 신고 처리 실패: ${error.message}`);
  }
}

export async function getAdminHomeBanners(): Promise<AdminHomeBannerItem[]> {
  await requireAdmin();
  const serviceClient = createServiceRoleSupabaseClient();

  const { data, error } = await serviceClient
    .from("home_banners")
    .select("id,title,subtitle,image_url,link_url,sort_order,is_active,created_at")
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: true });

  if (error) {
    const isMissingTable = error.message.includes("does not exist") || error.message.includes("Could not find the table");
    if (isMissingTable) {
      return [];
    }

    throw new Error(`배너 목록 조회 실패: ${error.message}`);
  }

  return (data ?? []).map((item) => ({
    id: item.id,
    title: item.title,
    subtitle: item.subtitle ?? "",
    imageUrl: item.image_url,
    linkUrl: item.link_url ?? null,
    sortOrder: typeof item.sort_order === "number" ? item.sort_order : 0,
    isActive: item.is_active === true,
    createdAt: item.created_at,
  }));
}

function isValidBannerLinkUrl(value: string) {
  if (!value) return true;
  if (value.startsWith("/")) return true;
  return /^https:\/\/[^\s]+$/i.test(value);
}

export async function saveAdminHomeBanner(input: SaveAdminHomeBannerInput) {
  await requireAdmin();
  const serviceClient = createServiceRoleSupabaseClient();

  const normalizedTitle = input.title.trim();
  const normalizedSubtitle = input.subtitle.trim();
  const normalizedImageUrl = input.imageUrl.trim();
  const normalizedLinkUrl = input.linkUrl.trim();
  const normalizedSortOrder = Number.isFinite(input.sortOrder) ? Math.max(0, Math.floor(input.sortOrder)) : 0;

  if (normalizedTitle.length < 1) {
    throw new Error("invalid-title");
  }

  if (!normalizedImageUrl) {
    throw new Error("invalid-image-url");
  }

  if (!isValidBannerLinkUrl(normalizedLinkUrl)) {
    throw new Error("invalid-link-url");
  }

  const { data: conflictingRows, error: conflictingRowsError } = await serviceClient
    .from("home_banners")
    .select("id,sort_order")
    .gte("sort_order", normalizedSortOrder)
    .order("sort_order", { ascending: false });

  if (conflictingRowsError) {
    throw new Error(`배너 순서 조회 실패: ${conflictingRowsError.message}`);
  }

  for (const row of conflictingRows ?? []) {
    if (input.id && row.id === input.id) continue;

    const { error: shiftError } = await serviceClient
      .from("home_banners")
      .update({ sort_order: (typeof row.sort_order === "number" ? row.sort_order : 0) + 1 })
      .eq("id", row.id);

    if (shiftError) {
      throw new Error(`배너 순서 조정 실패: ${shiftError.message}`);
    }
  }

  if (input.id) {
    const { error } = await serviceClient
      .from("home_banners")
      .update({
        title: normalizedTitle,
        subtitle: normalizedSubtitle || null,
        image_url: normalizedImageUrl,
        link_url: normalizedLinkUrl || null,
        sort_order: normalizedSortOrder,
        is_active: input.isActive,
      })
      .eq("id", input.id);

    if (error) {
      throw new Error(`배너 수정 실패: ${error.message}`);
    }

    return;
  }

  const { error } = await serviceClient.from("home_banners").insert({
    title: normalizedTitle,
    subtitle: normalizedSubtitle || null,
    image_url: normalizedImageUrl,
    link_url: normalizedLinkUrl || null,
    sort_order: normalizedSortOrder,
    is_active: input.isActive,
  });

  if (error) {
    throw new Error(`배너 등록 실패: ${error.message}`);
  }
}

export async function updateAdminHomeBannerActive(id: string, isActive: boolean) {
  await requireAdmin();
  const serviceClient = createServiceRoleSupabaseClient();

  const { error } = await serviceClient.from("home_banners").update({ is_active: isActive }).eq("id", id);

  if (error) {
    throw new Error(`배너 노출 설정 실패: ${error.message}`);
  }
}

export async function deleteAdminHomeBanner(id: string) {
  await requireAdmin();
  const serviceClient = createServiceRoleSupabaseClient();

  const { error } = await serviceClient.from("home_banners").delete().eq("id", id);

  if (error) {
    throw new Error(`배너 삭제 실패: ${error.message}`);
  }
}

function isMissingTable(message: string) {
  return message.includes("does not exist") || message.includes("Could not find the table");
}

function normalizeInventoryQuantity(value: number) {
  if (!Number.isFinite(value)) {
    throw new Error("invalid-quantity");
  }

  if (!Number.isInteger(value)) {
    throw new Error("invalid-quantity");
  }

  if (value < 0) {
    throw new Error("invalid-quantity");
  }

  if (value > 999999) {
    throw new Error("invalid-quantity");
  }

  return value;
}

async function insertInventoryHistory(
  serviceClient: ReturnType<typeof createServiceRoleSupabaseClient>,
  input: {
    productId: string;
    optionName?: string | null;
    prevQuantity: number;
    newQuantity: number;
    changedBy: string;
  },
) {
  const { error } = await serviceClient.from("inventory_history").insert({
    product_id: input.productId,
    option_name: input.optionName ?? null,
    prev_quantity: input.prevQuantity,
    new_quantity: input.newQuantity,
    changed_by: input.changedBy,
  });

  if (error && !isMissingTable(error.message)) {
    throw new Error(`재고 이력 저장 실패: ${error.message}`);
  }
}

async function syncProductStockFromOptions(serviceClient: ReturnType<typeof createServiceRoleSupabaseClient>, productId: string, changedBy: string) {
  const { data: optionRows, error: optionError } = await serviceClient
    .from("product_option_stocks")
    .select("stock_quantity,is_sold_out")
    .eq("product_id", productId);

  if (optionError) {
    throw new Error(`옵션 재고 동기화 실패: ${optionError.message}`);
  }

  const total = (optionRows ?? []).reduce((sum, row) => sum + (typeof row.stock_quantity === "number" ? row.stock_quantity : 0), 0);
  const hasManualSoldOut = (optionRows ?? []).some((row) => row.is_sold_out === true);
  const autoSoldOut = total <= 0;
  const nextSoldOut = hasManualSoldOut || autoSoldOut;

  const { data: prevProductStock, error: prevError } = await serviceClient
    .from("product_stocks")
    .select("stock_quantity")
    .eq("product_id", productId)
    .maybeSingle();

  if (prevError && !isMissingTable(prevError.message)) {
    throw new Error(`기존 총 재고 조회 실패: ${prevError.message}`);
  }

  const prevQuantity = typeof prevProductStock?.stock_quantity === "number" ? prevProductStock.stock_quantity : 0;

  const { error: syncError } = await serviceClient.from("product_stocks").upsert(
    {
      product_id: productId,
      stock_quantity: total,
      is_sold_out: nextSoldOut,
    },
    { onConflict: "product_id" },
  );

  if (syncError) {
    throw new Error(`총 재고 동기화 실패: ${syncError.message}`);
  }

  if (prevQuantity !== total) {
    await insertInventoryHistory(serviceClient, {
      productId,
      optionName: null,
      prevQuantity,
      newQuantity: total,
      changedBy,
    });
  }
}

export async function getAdminInventoryItems(filters?: AdminInventoryFilters): Promise<AdminInventoryItem[]> {
  await requireAdmin();
  const serviceClient = createServiceRoleSupabaseClient();

  let productQuery = serviceClient.from("products").select("id,name,brand,image_url").order("created_at", { ascending: false });

  const q = filters?.q?.trim();
  if (q) {
    productQuery = productQuery.ilike("name", `%${q}%`);
  }

  const { data: products, error: productError } = await productQuery;

  if (productError) {
    throw new Error(`재고 상품 조회 실패: ${productError.message}`);
  }

  if (!products || products.length === 0) {
    return [];
  }

  const productIds = products.map((product) => product.id);

  const [productStockResult, optionStockResult] = await Promise.all([
    serviceClient.from("product_stocks").select("product_id,stock_quantity,is_sold_out").in("product_id", productIds),
    serviceClient.from("product_option_stocks").select("product_id,option_value,stock_quantity,is_sold_out").in("product_id", productIds),
  ]);

  const productStockRows =
    productStockResult.error && isMissingTable(productStockResult.error.message)
      ? []
      : productStockResult.error
        ? (() => {
            throw new Error(`상품 재고 조회 실패: ${productStockResult.error.message}`);
          })()
        : (productStockResult.data ?? []);

  const optionStockRows =
    optionStockResult.error && isMissingTable(optionStockResult.error.message)
      ? []
      : optionStockResult.error
        ? (() => {
            throw new Error(`옵션 재고 조회 실패: ${optionStockResult.error.message}`);
          })()
        : (optionStockResult.data ?? []);

  const productStockMap = new Map(productStockRows.map((row) => [row.product_id, row]));
  const optionStockMap = new Map<string, AdminInventoryOptionStock[]>();

  for (const row of optionStockRows) {
    const stockQuantity = typeof row.stock_quantity === "number" ? row.stock_quantity : 0;
    const isManualSoldOut = row.is_sold_out === true;
    const isSoldOut = isManualSoldOut || stockQuantity <= 0;

    const list = optionStockMap.get(row.product_id) ?? [];
    list.push({
      optionValue: row.option_value,
      stockQuantity,
      isSoldOut,
      isManualSoldOut,
      isLowStock: !isSoldOut && stockQuantity <= 5,
    });
    optionStockMap.set(row.product_id, list);
  }

  let mapped = products.map((product) => {
    const optionStocks = (optionStockMap.get(product.id) ?? []).sort((a, b) => a.optionValue.localeCompare(b.optionValue));
    const hasOptions = optionStocks.length > 0;
    const productStock = productStockMap.get(product.id);

    const autoTotal = hasOptions ? optionStocks.reduce((sum, option) => sum + option.stockQuantity, 0) : typeof productStock?.stock_quantity === "number" ? productStock.stock_quantity : 0;
    const isManualSoldOut = hasOptions
      ? optionStocks.some((option) => option.isManualSoldOut)
      : productStock?.is_sold_out === true;

    const isSoldOut = isManualSoldOut || autoTotal <= 0;

    return {
      productId: product.id,
      productName: product.name,
      brand: product.brand,
      imageUrl: product.image_url,
      totalStockQuantity: autoTotal,
      isSoldOut,
      isManualSoldOut,
      isLowStock: !isSoldOut && autoTotal <= 5,
      hasOptions,
      optionStocks,
    } as AdminInventoryItem;
  });

  if (filters?.soldOut === "soldout") {
    mapped = mapped.filter((item) => item.isSoldOut);
  }

  if (filters?.soldOut === "onsale") {
    mapped = mapped.filter((item) => !item.isSoldOut);
  }

  if (filters?.lowStock === "1") {
    mapped = mapped.filter((item) => item.isLowStock);
  }

  if (filters?.optionsOnly === "1") {
    mapped = mapped.filter((item) => item.hasOptions);
  }

  return mapped;
}

export async function saveAdminProductStock(productId: string, stockQuantity: number, isSoldOut: boolean) {
  const { user } = await requireAdmin();
  const serviceClient = createServiceRoleSupabaseClient();

  const normalizedQuantity = normalizeInventoryQuantity(stockQuantity);

  const { data: optionRows, error: optionError } = await serviceClient.from("product_option_stocks").select("id").eq("product_id", productId).limit(1);

  if (optionError && !isMissingTable(optionError.message)) {
    throw new Error(`옵션 재고 확인 실패: ${optionError.message}`);
  }

  if ((optionRows ?? []).length > 0) {
    throw new Error("옵션 재고가 있는 상품은 총 재고를 직접 수정할 수 없습니다.");
  }

  const { data: prevRow, error: prevError } = await serviceClient
    .from("product_stocks")
    .select("stock_quantity")
    .eq("product_id", productId)
    .maybeSingle();

  if (prevError && !isMissingTable(prevError.message)) {
    throw new Error(`기존 재고 조회 실패: ${prevError.message}`);
  }

  const prevQuantity = typeof prevRow?.stock_quantity === "number" ? prevRow.stock_quantity : 0;
  const autoSoldOut = normalizedQuantity <= 0;
  const nextSoldOut = isSoldOut || autoSoldOut;

  const { error } = await serviceClient.from("product_stocks").upsert(
    {
      product_id: productId,
      stock_quantity: normalizedQuantity,
      is_sold_out: nextSoldOut,
    },
    { onConflict: "product_id" },
  );

  if (error) {
    throw new Error(`상품 재고 저장 실패: ${error.message}`);
  }

  if (prevQuantity !== normalizedQuantity) {
    await insertInventoryHistory(serviceClient, {
      productId,
      optionName: null,
      prevQuantity,
      newQuantity: normalizedQuantity,
      changedBy: user.email ?? "admin",
    });
  }
}

export async function saveAdminProductOptionStock(
  productId: string,
  optionValue: string,
  stockQuantity: number,
  isSoldOut: boolean,
  originOptionValue?: string,
) {
  const { user } = await requireAdmin();
  const serviceClient = createServiceRoleSupabaseClient();

  const normalizedOption = optionValue.trim();
  const normalizedOrigin = originOptionValue?.trim() || "";

  if (!normalizedOption) {
    throw new Error("invalid-option");
  }

  const normalizedQuantity = normalizeInventoryQuantity(stockQuantity);

  const { data: existingRows, error: existingError } = await serviceClient
    .from("product_option_stocks")
    .select("option_value,stock_quantity,is_sold_out")
    .eq("product_id", productId);

  if (existingError) {
    throw new Error(`옵션 조회 실패: ${existingError.message}`);
  }

  const currentRows = existingRows ?? [];

  const duplicated = currentRows.some(
    (row) => row.option_value.toLowerCase() === normalizedOption.toLowerCase() && row.option_value.toLowerCase() !== normalizedOrigin.toLowerCase(),
  );

  if (duplicated) {
      throw new Error("duplicated-option");
  }

  const targetPrev = normalizedOrigin
    ? currentRows.find((row) => row.option_value.toLowerCase() === normalizedOrigin.toLowerCase())
    : currentRows.find((row) => row.option_value.toLowerCase() === normalizedOption.toLowerCase());

  const prevQuantity = typeof targetPrev?.stock_quantity === "number" ? targetPrev.stock_quantity : 0;

  if (normalizedOrigin && normalizedOrigin.toLowerCase() !== normalizedOption.toLowerCase() && targetPrev) {
    const { error: deleteOriginError } = await serviceClient
      .from("product_option_stocks")
      .delete()
      .eq("product_id", productId)
      .eq("option_value", targetPrev.option_value);

    if (deleteOriginError) {
      throw new Error(`옵션명 변경 처리 실패: ${deleteOriginError.message}`);
    }
  }

  const autoSoldOut = normalizedQuantity <= 0;
  const nextSoldOut = isSoldOut || autoSoldOut;

  const { error } = await serviceClient.from("product_option_stocks").upsert(
    {
      product_id: productId,
      option_value: normalizedOption,
      stock_quantity: normalizedQuantity,
      is_sold_out: nextSoldOut,
    },
    { onConflict: "product_id,option_value" },
  );

  if (error) {
    throw new Error(`옵션 재고 저장 실패: ${error.message}`);
  }

  if (prevQuantity !== normalizedQuantity) {
    await insertInventoryHistory(serviceClient, {
      productId,
      optionName: normalizedOption,
      prevQuantity,
      newQuantity: normalizedQuantity,
      changedBy: user.email ?? "admin",
    });
  }

  await syncProductStockFromOptions(serviceClient, productId, user.email ?? "admin");
}

export async function deleteAdminProductOptionStock(productId: string, optionValue: string) {
  const { user } = await requireAdmin();
  const serviceClient = createServiceRoleSupabaseClient();

  const normalizedOption = optionValue.trim();

  const { data: prevRow, error: prevError } = await serviceClient
    .from("product_option_stocks")
    .select("stock_quantity")
    .eq("product_id", productId)
    .eq("option_value", normalizedOption)
    .maybeSingle();

  if (prevError) {
    throw new Error(`삭제 대상 옵션 조회 실패: ${prevError.message}`);
  }

  const prevQuantity = typeof prevRow?.stock_quantity === "number" ? prevRow.stock_quantity : 0;

  const { error } = await serviceClient.from("product_option_stocks").delete().eq("product_id", productId).eq("option_value", normalizedOption);

  if (error) {
    throw new Error(`옵션 재고 삭제 실패: ${error.message}`);
  }

  await insertInventoryHistory(serviceClient, {
    productId,
    optionName: normalizedOption,
    prevQuantity,
    newQuantity: 0,
    changedBy: user.email ?? "admin",
  });

  await syncProductStockFromOptions(serviceClient, productId, user.email ?? "admin");
}

export async function getAdminProductCategories() {
  const supabase = await getAdminSupabaseClient();

  const { data, error } = await supabase.from("products").select("category").order("category", { ascending: true });

  if (error) {
    throw new Error(`카테고리 조회 실패: ${error.message}`);
  }

  const categories = Array.from(new Set((data ?? []).map((item) => item.category).filter((category): category is string => Boolean(category))));
  return categories;
}

export async function getAdminProducts(filters?: AdminProductListFilters): Promise<AdminProductListItem[]> {
  const supabase = await getAdminSupabaseClient();

  let query = supabase.from("products").select("id,name,brand,category,price,is_visible,created_at,view_count");

  if (filters?.q) {
    query = query.ilike("name", `%${filters.q}%`);
  }

  if (filters?.category && filters.category !== "all") {
    query = query.eq("category", filters.category);
  }

  if (filters?.visibility === "visible") {
    query = query.eq("is_visible", true);
  }

  if (filters?.visibility === "hidden") {
    query = query.eq("is_visible", false);
  }

  switch (filters?.sort) {
    case "price-asc":
      query = query.order("price", { ascending: true });
      break;
    case "price-desc":
      query = query.order("price", { ascending: false });
      break;
    case "popular":
      query = query.order("view_count", { ascending: false }).order("created_at", { ascending: false });
      break;
    case "newest":
    default:
      query = query.order("created_at", { ascending: false });
      break;
  }

  const { data, error } = await query;

  if (error) {
    throw new Error(`상품 목록 조회 실패: ${error.message}`);
  }

  return (data ?? []).map((product) => ({
    id: product.id,
    name: product.name,
    brand: product.brand,
    category: product.category,
    price: product.price,
    isVisible: product.is_visible === true,
    createdAt: product.created_at,
  }));
}

export async function getAdminProductById(id: string): Promise<AdminProductDetail | null> {
  const supabase = await getAdminSupabaseClient();

  const { data, error } = await supabase
    .from("products")
    .select("id,name,brand,category,subcategory,price,sale_price,description,image_url,is_visible,created_at")
    .eq("id", id)
    .maybeSingle();

  if (error) {
    throw new Error(`상품 상세 조회 실패: ${error.message}`);
  }

  if (!data) return null;

  return {
    id: data.id,
    name: data.name,
    brand: data.brand,
    category: data.category,
    subcategory: data.subcategory,
    price: data.price,
    salePrice: data.sale_price,
    description: data.description,
    imageUrl: data.image_url,
    isVisible: data.is_visible === true,
    createdAt: data.created_at,
  };
}

export async function createAdminProduct(input: CreateAdminProductInput) {
  const supabase = await getAdminSupabaseClient();

  const { data, error } = await supabase
    .from("products")
    .insert({
      name: input.name,
      brand: input.brand,
      category: input.category,
      subcategory: input.subcategory || null,
      price: input.price,
      sale_price: input.salePrice,
      description: input.description || null,
      image_url: input.imageUrl || null,
      is_visible: input.isVisible,
    })
    .select("id")
    .single();

  if (error || !data?.id) {
    throw new Error(`상품 등록 실패: ${error?.message ?? "id를 반환하지 못했습니다."}`);
  }

  if (input.detailImageUrl) {
    const { error: detailInsertError } = await supabase.from("product_images").insert({
      product_id: data.id,
      image_url: input.detailImageUrl,
      is_main: false,
    });

    if (detailInsertError) {
      throw new Error(`상세 이미지 등록 실패: ${detailInsertError.message}`);
    }
  }

  return data.id;
}

export async function updateAdminProduct(id: string, input: UpdateAdminProductInput) {
  const supabase = await getAdminSupabaseClient();

  const { error } = await supabase
    .from("products")
    .update({
      name: input.name,
      brand: input.brand,
      category: input.category,
      subcategory: input.subcategory || null,
      price: input.price,
      sale_price: input.salePrice,
      description: input.description || null,
      image_url: input.imageUrl || null,
      is_visible: input.isVisible,
    })
    .eq("id", id);

  if (error) {
    throw new Error(`상품 수정 실패: ${error.message}`);
  }

  if (input.detailImageUrl) {
    const { data: existingDetailImage, error: detailSelectError } = await supabase
      .from("product_images")
      .select("id")
      .eq("product_id", id)
      .eq("is_main", false)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (detailSelectError) {
      throw new Error(`상세 이미지 조회 실패: ${detailSelectError.message}`);
    }

    if (existingDetailImage) {
      const { error: detailUpdateError } = await supabase
        .from("product_images")
        .update({ image_url: input.detailImageUrl, is_main: false })
        .eq("id", existingDetailImage.id);

      if (detailUpdateError) {
        throw new Error(`상세 이미지 수정 실패: ${detailUpdateError.message}`);
      }
    } else {
      const { error: detailInsertError } = await supabase.from("product_images").insert({
        product_id: id,
        image_url: input.detailImageUrl,
        is_main: false,
      });

      if (detailInsertError) {
        throw new Error(`상세 이미지 저장 실패: ${detailInsertError.message}`);
      }
    }
  }
}
