import type { SupabaseClient } from "@supabase/supabase-js";

type StockSource = "product" | "option";

type StockRow = {
  stock_quantity: number | null;
  is_sold_out: boolean | null;
};

type ProductStockRow = StockRow & {
  product_id: string;
};

type OptionStockRow = StockRow & {
  product_id: string;
  option_value: string;
};

type OptionStockFetchResult = {
  tableExists: boolean;
  row: OptionStockRow | null;
  hasAnyOptionForProduct: boolean;
};

export type StockSnapshot = {
  managed: boolean;
  source: StockSource | null;
  availableQuantity: number;
  isSoldOut: boolean;
};

export type StockConsumeRecord = {
  source: StockSource;
  productId: string;
  optionValue: string;
  quantity: number;
};

function isMissingTableError(message: string) {
  return message.includes("does not exist") || message.includes("Could not find the table");
}

async function fetchProductStockRow(supabase: SupabaseClient, productId: string) {
  const { data, error } = await supabase.from("product_stocks").select("product_id,stock_quantity,is_sold_out").eq("product_id", productId).maybeSingle();

  if (error) {
    if (isMissingTableError(error.message)) {
      return { tableExists: false, row: null as ProductStockRow | null };
    }

    throw new Error(`상품 재고 조회 실패: ${error.message}`);
  }

  return { tableExists: true, row: (data as ProductStockRow | null) ?? null };
}

async function fetchOptionStockRow(supabase: SupabaseClient, productId: string, optionValue: string): Promise<OptionStockFetchResult> {
  const { data, error } = await supabase
    .from("product_option_stocks")
    .select("product_id,option_value,stock_quantity,is_sold_out")
    .eq("product_id", productId)
    .eq("option_value", optionValue)
    .maybeSingle();

  if (error) {
    if (isMissingTableError(error.message)) {
      return { tableExists: false, row: null, hasAnyOptionForProduct: false };
    }

    throw new Error(`옵션 재고 조회 실패: ${error.message}`);
  }

  const { data: anyOptionRows, error: anyOptionError } = await supabase
    .from("product_option_stocks")
    .select("id")
    .eq("product_id", productId)
    .limit(1);

  if (anyOptionError) {
    throw new Error(`옵션 재고 존재 여부 조회 실패: ${anyOptionError.message}`);
  }

  return {
    tableExists: true,
    row: (data as OptionStockRow | null) ?? null,
    hasAnyOptionForProduct: Array.isArray(anyOptionRows) && anyOptionRows.length > 0,
  };
}

export async function getAvailableStockSnapshot(supabase: SupabaseClient, productId: string, optionValue: string): Promise<StockSnapshot> {
  const [
    { tableExists: productTableExists, row: productRow },
    { tableExists: optionTableExists, row: optionRow, hasAnyOptionForProduct },
  ] = await Promise.all([fetchProductStockRow(supabase, productId), fetchOptionStockRow(supabase, productId, optionValue)]);

  if (optionRow) {
    const available = Math.max(0, Number(optionRow.stock_quantity ?? 0));
    const soldOut = optionRow.is_sold_out === true || available <= 0;

    return {
      managed: true,
      source: "option",
      availableQuantity: soldOut ? 0 : available,
      isSoldOut: soldOut,
    };
  }

  if (hasAnyOptionForProduct && !optionRow) {
    return {
      managed: true,
      source: "option",
      availableQuantity: 0,
      isSoldOut: true,
    };
  }

  if (productRow) {
    const available = Math.max(0, Number(productRow.stock_quantity ?? 0));
    const soldOut = productRow.is_sold_out === true || available <= 0;

    return {
      managed: true,
      source: "product",
      availableQuantity: soldOut ? 0 : available,
      isSoldOut: soldOut,
    };
  }

  const hasAnyStockTable = productTableExists || optionTableExists;

  if (!hasAnyStockTable) {
    return {
      managed: false,
      source: null,
      availableQuantity: 0,
      isSoldOut: false,
    };
  }

  return {
    managed: true,
    source: "product",
    availableQuantity: 0,
    isSoldOut: true,
  };
}

export async function assertStockAvailable(supabase: SupabaseClient, productId: string, optionValue: string, requiredQuantity: number) {
  const snapshot = await getAvailableStockSnapshot(supabase, productId, optionValue);

  if (!snapshot.managed) {
    return;
  }

  if (snapshot.isSoldOut || snapshot.availableQuantity <= 0) {
    throw new Error("품절된 상품입니다.");
  }

  if (snapshot.availableQuantity < requiredQuantity) {
    throw new Error(`재고가 부족합니다. 현재 재고: ${snapshot.availableQuantity}개`);
  }
}

export async function consumeStock(supabase: SupabaseClient, productId: string, optionValue: string, quantity: number): Promise<StockConsumeRecord | null> {
  const normalizedQuantity = Math.max(1, Math.floor(quantity));

  for (let attempt = 0; attempt < 3; attempt += 1) {
    const snapshot = await getAvailableStockSnapshot(supabase, productId, optionValue);

    if (!snapshot.managed || !snapshot.source) {
      return null;
    }

    if (snapshot.isSoldOut || snapshot.availableQuantity < normalizedQuantity) {
      throw new Error(`재고가 부족합니다. 현재 재고: ${snapshot.availableQuantity}개`);
    }

    const nextQuantity = snapshot.availableQuantity - normalizedQuantity;
    const nextSoldOut = nextQuantity <= 0;

    if (snapshot.source === "option") {
      const { error } = await supabase
        .from("product_option_stocks")
        .update({
          stock_quantity: nextQuantity,
          is_sold_out: nextSoldOut,
        })
        .eq("product_id", productId)
        .eq("option_value", optionValue)
        .eq("stock_quantity", snapshot.availableQuantity);

      if (error) {
        throw new Error(`옵션 재고 차감 실패: ${error.message}`);
      }

      const { data: updatedRow, error: verifyError } = await supabase
        .from("product_option_stocks")
        .select("stock_quantity")
        .eq("product_id", productId)
        .eq("option_value", optionValue)
        .maybeSingle();

      if (verifyError) {
        throw new Error(`옵션 재고 차감 검증 실패: ${verifyError.message}`);
      }

      if (updatedRow && Number(updatedRow.stock_quantity ?? -1) === nextQuantity) {
        return {
          source: "option",
          productId,
          optionValue,
          quantity: normalizedQuantity,
        };
      }

      continue;
    }

    const { error } = await supabase
      .from("product_stocks")
      .update({
        stock_quantity: nextQuantity,
        is_sold_out: nextSoldOut,
      })
      .eq("product_id", productId)
      .eq("stock_quantity", snapshot.availableQuantity);

    if (error) {
      throw new Error(`상품 재고 차감 실패: ${error.message}`);
    }

    const { data: updatedRow, error: verifyError } = await supabase.from("product_stocks").select("stock_quantity").eq("product_id", productId).maybeSingle();

    if (verifyError) {
      throw new Error(`상품 재고 차감 검증 실패: ${verifyError.message}`);
    }

    if (updatedRow && Number(updatedRow.stock_quantity ?? -1) === nextQuantity) {
      return {
        source: "product",
        productId,
        optionValue,
        quantity: normalizedQuantity,
      };
    }
  }

  throw new Error("동시 주문으로 재고가 변경되었습니다. 장바구니를 새로고침 후 다시 결제해주세요.");
}

export async function restoreConsumedStocks(supabase: SupabaseClient, records: StockConsumeRecord[]) {
  for (const record of records) {
    if (record.source === "option") {
      const { data: row, error: rowError } = await supabase
        .from("product_option_stocks")
        .select("stock_quantity")
        .eq("product_id", record.productId)
        .eq("option_value", record.optionValue)
        .maybeSingle();

      if (rowError || !row) continue;

      const current = Math.max(0, Number(row.stock_quantity ?? 0));
      const next = current + record.quantity;

      await supabase
        .from("product_option_stocks")
        .update({
          stock_quantity: next,
          is_sold_out: next <= 0,
        })
        .eq("product_id", record.productId)
        .eq("option_value", record.optionValue);

      continue;
    }

    const { data: row, error: rowError } = await supabase.from("product_stocks").select("stock_quantity").eq("product_id", record.productId).maybeSingle();

    if (rowError || !row) continue;

    const current = Math.max(0, Number(row.stock_quantity ?? 0));
    const next = current + record.quantity;

    await supabase
      .from("product_stocks")
      .update({
        stock_quantity: next,
        is_sold_out: next <= 0,
      })
      .eq("product_id", record.productId);
  }
}
