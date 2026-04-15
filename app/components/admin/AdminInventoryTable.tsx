"use client";

/* eslint-disable @next/next/no-img-element */

import Link from "next/link";
import { useMemo, useState } from "react";
import { useFormStatus } from "react-dom";
import type { AdminInventoryItem } from "@/lib/admin";

type AdminInventoryTableProps = {
  items: AdminInventoryItem[];
  onSaveProductStock: (formData: FormData) => Promise<void>;
  onSaveOptionStock: (formData: FormData) => Promise<void>;
  onDeleteOptionStock: (formData: FormData) => Promise<void>;
};

const FALLBACK_IMAGE = "https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=400&q=80";

function StatusBadge({ item }: { item: AdminInventoryItem }) {
  if (item.isSoldOut) {
    return <span className="inline-flex rounded-full bg-rose-100 px-2.5 py-1 text-xs font-semibold text-rose-700">품절</span>;
  }

  if (item.isLowStock) {
    return <span className="inline-flex rounded-full bg-amber-100 px-2.5 py-1 text-xs font-semibold text-amber-700">재고 부족</span>;
  }

  return <span className="inline-flex rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-semibold text-emerald-700">판매 가능</span>;
}

function SaveButton({ disabled }: { disabled?: boolean }) {
  const { pending } = useFormStatus();

  return (
    <button
      type="submit"
      disabled={pending || disabled}
      className="h-10 rounded-md bg-slate-900 px-3 text-xs font-medium text-white hover:bg-black disabled:cursor-not-allowed disabled:opacity-40"
    >
      {pending ? "저장 중..." : "저장"}
    </button>
  );
}

function DeleteButton({ formAction, onConfirm }: { formAction: (formData: FormData) => Promise<void>; onConfirm: (event: React.MouseEvent) => void }) {
  const { pending } = useFormStatus();

  return (
    <button
      type="submit"
      formAction={formAction}
      disabled={pending}
      className="h-10 rounded-md border border-rose-300 px-3 text-xs text-rose-700 hover:bg-rose-50 disabled:opacity-40"
      onClick={onConfirm}
    >
      {pending ? "삭제 중..." : "삭제"}
    </button>
  );
}

export default function AdminInventoryTable({ items, onSaveProductStock, onSaveOptionStock, onDeleteOptionStock }: AdminInventoryTableProps) {
  const [draftOptionName, setDraftOptionName] = useState<Record<string, string>>({});
  const [productStockDraft, setProductStockDraft] = useState<Record<string, number>>({});
  const [productSoldOutDraft, setProductSoldOutDraft] = useState<Record<string, boolean>>({});
  const [optionDraft, setOptionDraft] = useState<Record<string, { optionValue: string; quantity: number; isSoldOut: boolean }>>({});

  const initialProductState = useMemo(
    () =>
      new Map(
        items.map((item) => [
          item.productId,
          {
            stockQuantity: item.totalStockQuantity,
            isSoldOut: item.isManualSoldOut,
          },
        ]),
      ),
    [items],
  );

  if (items.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-slate-300 py-12 text-center">
        <p className="text-sm text-slate-500">조건에 맞는 상품이 없습니다.</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {items.map((item) => {
        const stockDraftValue = productStockDraft[item.productId] ?? item.totalStockQuantity;
        const soldOutDraftValue = productSoldOutDraft[item.productId] ?? item.isManualSoldOut;
        const productChanged =
          stockDraftValue !== (initialProductState.get(item.productId)?.stockQuantity ?? item.totalStockQuantity) ||
          soldOutDraftValue !== (initialProductState.get(item.productId)?.isSoldOut ?? item.isManualSoldOut);

        return (
          <article key={item.productId} className="rounded-xl border border-slate-200 bg-white p-4">
            <div className="grid gap-4 md:grid-cols-[120px_1fr]">
              <Link href={`/products/${item.productId}`} className="overflow-hidden rounded-lg border border-slate-200 bg-slate-50">
                <img
                  src={item.imageUrl || FALLBACK_IMAGE}
                  alt={item.productName}
                  className="aspect-square w-full object-cover"
                  onError={(event) => {
                    event.currentTarget.src = FALLBACK_IMAGE;
                  }}
                />
              </Link>

              <div className="space-y-4">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-xs text-slate-500">{item.brand}</p>
                    <Link href={`/products/${item.productId}`} className="text-base font-semibold text-slate-900 hover:underline">
                      {item.productName}
                    </Link>
                  </div>

                  <StatusBadge item={item} />
                </div>

                <form action={onSaveProductStock} className="grid gap-2 rounded-lg border border-slate-200 p-3 md:grid-cols-[1fr_150px_auto] md:items-end">
                  <input type="hidden" name="productId" value={item.productId} />

                  <div className="space-y-1">
                    <label className="text-xs text-slate-500">총 재고 수량</label>
                    <input
                      name="stockQuantity"
                      type="number"
                      min={0}
                      step={1}
                      value={stockDraftValue}
                      onChange={(event) => setProductStockDraft((prev) => ({ ...prev, [item.productId]: Number(event.target.value) }))}
                      disabled={item.hasOptions}
                      className="h-10 w-full rounded-md border border-slate-200 px-3 text-sm disabled:bg-slate-100 disabled:text-slate-400"
                    />
                    {item.hasOptions ? <p className="text-[11px] text-slate-500">옵션 상품은 총 재고가 옵션 합계로 자동 계산됩니다.</p> : null}
                  </div>

                  <label className="inline-flex h-10 items-center gap-2 rounded-md border border-slate-200 px-3 text-sm text-slate-700">
                    <input
                      name="isSoldOut"
                      type="checkbox"
                      value="1"
                      checked={soldOutDraftValue}
                      onChange={(event) => setProductSoldOutDraft((prev) => ({ ...prev, [item.productId]: event.target.checked }))}
                      className="h-4 w-4"
                    />
                    수동 품절
                  </label>

                  <SaveButton disabled={!productChanged || item.hasOptions} />
                </form>

                <div className="rounded-lg border border-slate-200 p-3">
                  <div className="mb-2 flex items-center justify-between">
                    <p className="text-sm font-medium text-slate-900">옵션별 재고</p>
                  </div>

                  <div className="space-y-2">
                    {item.optionStocks.length > 0 ? (
                      item.optionStocks.map((option) => {
                        const optionKey = `${item.productId}::${option.optionValue}`;
                        const optionState = optionDraft[optionKey] ?? {
                          optionValue: option.optionValue,
                          quantity: option.stockQuantity,
                          isSoldOut: option.isManualSoldOut,
                        };

                        const optionChanged =
                          optionState.optionValue !== option.optionValue ||
                          optionState.quantity !== option.stockQuantity ||
                          optionState.isSoldOut !== option.isManualSoldOut;

                        return (
                          <form key={optionKey} action={onSaveOptionStock} className="grid gap-2 md:grid-cols-[1fr_120px_120px_auto_auto] md:items-end">
                            <input type="hidden" name="productId" value={item.productId} />
                            <input type="hidden" name="originOptionValue" value={option.optionValue} />

                            <div className="space-y-1">
                              <label className="text-xs text-slate-500">옵션명</label>
                              <input
                                name="optionValue"
                                value={optionState.optionValue}
                                onChange={(event) =>
                                  setOptionDraft((prev) => ({
                                    ...prev,
                                    [optionKey]: {
                                      ...optionState,
                                      optionValue: event.target.value,
                                    },
                                  }))
                                }
                                className="h-10 w-full rounded-md border border-slate-200 px-3 text-sm"
                              />
                            </div>

                            <div className="space-y-1">
                              <label className="text-xs text-slate-500">재고</label>
                              <input
                                name="stockQuantity"
                                type="number"
                                min={0}
                                step={1}
                                value={optionState.quantity}
                                onChange={(event) =>
                                  setOptionDraft((prev) => ({
                                    ...prev,
                                    [optionKey]: {
                                      ...optionState,
                                      quantity: Number(event.target.value),
                                    },
                                  }))
                                }
                                className="h-10 w-full rounded-md border border-slate-200 px-3 text-sm"
                              />
                            </div>

                            <label className="inline-flex h-10 items-center gap-2 rounded-md border border-slate-200 px-3 text-sm text-slate-700">
                              <input
                                name="isSoldOut"
                                type="checkbox"
                                value="1"
                                checked={optionState.isSoldOut}
                                onChange={(event) =>
                                  setOptionDraft((prev) => ({
                                    ...prev,
                                    [optionKey]: {
                                      ...optionState,
                                      isSoldOut: event.target.checked,
                                    },
                                  }))
                                }
                                className="h-4 w-4"
                              />
                              수동 품절
                            </label>

                            <SaveButton disabled={!optionChanged} />

                            <DeleteButton
                              formAction={onDeleteOptionStock}
                              onConfirm={(event) => {
                                const ok = window.confirm("옵션 재고를 삭제하시겠습니까?");
                                if (!ok) event.preventDefault();
                              }}
                            />
                          </form>
                        );
                      })
                    ) : (
                      <p className="text-xs text-slate-500">등록된 옵션 재고가 없습니다.</p>
                    )}
                  </div>

                  <form action={onSaveOptionStock} className="mt-3 grid gap-2 rounded-md border border-dashed border-slate-300 p-2 md:grid-cols-[1fr_120px_120px_auto] md:items-end">
                    <input type="hidden" name="productId" value={item.productId} />

                    <div className="space-y-1">
                      <label className="text-xs text-slate-500">신규 옵션명</label>
                      <input
                        name="optionValue"
                        value={draftOptionName[item.productId] ?? ""}
                        onChange={(event) => setDraftOptionName((prev) => ({ ...prev, [item.productId]: event.target.value }))}
                        placeholder="예: S, M, L 또는 블랙/95"
                        className="h-10 w-full rounded-md border border-slate-200 px-3 text-sm"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs text-slate-500">재고</label>
                      <input name="stockQuantity" type="number" min={0} step={1} defaultValue={0} className="h-10 w-full rounded-md border border-slate-200 px-3 text-sm" />
                    </div>

                    <label className="inline-flex h-10 items-center gap-2 rounded-md border border-slate-200 px-3 text-sm text-slate-700">
                      <input name="isSoldOut" type="checkbox" value="1" className="h-4 w-4" />
                      수동 품절
                    </label>

                    <SaveButton disabled={!(draftOptionName[item.productId]?.trim() ?? "")} />
                  </form>
                </div>
              </div>
            </div>
          </article>
        );
      })}
    </div>
  );
}
