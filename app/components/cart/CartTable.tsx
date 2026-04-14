"use client";

import Link from "next/link";
import type { CartItem } from "@/lib/cart";

type CartTableProps = {
  items: CartItem[];
  selectedKeys: Set<string>;
  isAllSelected: boolean;
  onToggleSelectAll: () => void;
  onToggleSelectItem: (item: CartItem) => void;
  onDecrease: (item: CartItem) => Promise<void>;
  onIncrease: (item: CartItem) => Promise<void>;
  onRemove: (item: CartItem) => Promise<void>;
};

const numberFormatter = new Intl.NumberFormat("ko-KR");

function itemKey(item: CartItem) {
  return `${item.id}::${item.option}`;
}

export default function CartTable({ items, selectedKeys, isAllSelected, onToggleSelectAll, onToggleSelectItem, onDecrease, onIncrease, onRemove }: CartTableProps) {
  if (items.length === 0) {
    return (
      <div className="rounded-xl border border-slate-200 py-16 text-center">
        <p className="text-sm text-slate-500">장바구니에 담긴 상품이 없습니다.</p>
        <Link href="/products" className="mt-4 inline-flex h-10 items-center justify-center rounded-md border border-slate-300 px-5 text-sm text-slate-700">
          쇼핑 계속하기
        </Link>
      </div>
    );
  }

  return (
    <>
      <div className="space-y-3 md:hidden">
        {items.map((item) => (
          <article key={`${item.id}-${item.option}`} className="rounded-lg border border-slate-200 p-4">
            <div className="flex items-start gap-3">
              <input
                type="checkbox"
                checked={selectedKeys.has(itemKey(item))}
                onChange={() => onToggleSelectItem(item)}
                className="mt-1 h-4 w-4 accent-slate-900"
              />
              <div className="h-24 w-20 shrink-0 overflow-hidden rounded-sm bg-slate-100">
                {item.image ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={item.image} alt={item.name} className="h-full w-full object-cover" />
                ) : (
                  <div className="flex h-full items-center justify-center text-[10px] tracking-[0.08em] text-slate-400">NO IMAGE</div>
                )}
              </div>

              <div className="min-w-0 flex-1">
                <p className="text-[10px] uppercase tracking-[0.08em] text-slate-400">{item.brand}</p>
                <p className="mt-1 text-sm font-medium text-slate-900">{item.name}</p>
                <p className="mt-1 text-xs text-slate-500">옵션 {item.option}</p>
                <p className="mt-2 text-sm font-semibold text-slate-900">₩{numberFormatter.format(item.price * item.quantity)}</p>
              </div>
            </div>

            <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-3">
              <div className="inline-flex items-center rounded-md border border-slate-300">
                <button type="button" onClick={() => onDecrease(item)} className="h-8 w-8 text-slate-700">
                  -
                </button>
                <span className="flex h-8 min-w-9 items-center justify-center border-x border-slate-300 px-2 text-sm text-slate-900">{item.quantity}</span>
                <button type="button" onClick={() => onIncrease(item)} className="h-8 w-8 text-slate-700">
                  +
                </button>
              </div>
              <button type="button" onClick={() => onRemove(item)} className="text-xs text-slate-400 underline-offset-2 hover:underline">
                삭제
              </button>
            </div>
          </article>
        ))}
      </div>

      <div className="hidden overflow-x-auto rounded-xl border border-slate-200 md:block">
        <table className="w-full min-w-[980px] border-collapse text-sm">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50/70 text-left text-[12px] text-slate-500">
              <th className="w-14 px-3 py-3 text-center font-medium">
                <input type="checkbox" checked={isAllSelected} onChange={onToggleSelectAll} className="h-4 w-4 accent-slate-900" />
              </th>
              <th className="px-3 py-3 font-medium">상품정보</th>
              <th className="w-40 px-3 py-3 text-center font-medium">수량</th>
              <th className="w-44 px-3 py-3 text-right font-medium">주문금액</th>
              <th className="w-24 px-3 py-3 text-center font-medium">삭제</th>
            </tr>
          </thead>
          <tbody>
            {items.map((item) => (
              <tr key={`${item.id}-${item.option}`} className="border-b border-slate-100 last:border-b-0">
                <td className="px-3 py-3 text-center align-top">
                  <input
                    type="checkbox"
                    checked={selectedKeys.has(itemKey(item))}
                    onChange={() => onToggleSelectItem(item)}
                    className="mt-1 h-4 w-4 accent-slate-900"
                  />
                </td>
                <td className="px-3 py-3">
                  <div className="flex items-start gap-3">
                    <div className="h-[92px] w-[78px] shrink-0 overflow-hidden rounded-sm bg-slate-100">
                      {item.image ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={item.image} alt={item.name} className="h-full w-full object-cover" />
                      ) : (
                        <div className="flex h-full items-center justify-center text-[10px] tracking-[0.08em] text-slate-400">NO IMAGE</div>
                      )}
                    </div>

                    <div className="min-w-0">
                      <p className="text-[10px] uppercase tracking-[0.08em] text-slate-400">{item.brand}</p>
                      <p className="mt-0.5 line-clamp-2 text-[13px] font-medium leading-5 text-slate-900">{item.name}</p>
                      <p className="mt-1 text-[11px] text-slate-500">옵션: {item.option}</p>
                    </div>
                  </div>
                </td>
                <td className="px-3 py-3 text-center align-top">
                  <div className="inline-flex items-center rounded-md border border-slate-300">
                    <button type="button" onClick={() => onDecrease(item)} className="h-8 w-8 text-slate-700">
                      -
                    </button>
                    <span className="flex h-8 min-w-9 items-center justify-center border-x border-slate-300 px-2 text-sm text-slate-900">{item.quantity}</span>
                    <button type="button" onClick={() => onIncrease(item)} className="h-8 w-8 text-slate-700">
                      +
                    </button>
                  </div>
                </td>
                <td className="px-3 py-3 text-right align-top">
                  <p className="text-[11px] text-slate-400">₩{numberFormatter.format(item.price)} × {item.quantity}</p>
                  <p className="mt-0.5 text-[16px] font-semibold text-slate-900">₩{numberFormatter.format(item.price * item.quantity)}</p>
                </td>
                <td className="px-3 py-3 text-center align-top">
                  <button type="button" onClick={() => onRemove(item)} className="text-[11px] text-slate-400 underline-offset-2 hover:underline">
                    삭제
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
