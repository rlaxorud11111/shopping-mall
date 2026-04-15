"use client";

import type { ChangeEventHandler, MouseEventHandler } from "react";
import { useRef, useState } from "react";
import { useFormStatus } from "react-dom";

type AdminInlineOrderStatusFieldsProps = {
  orderNumber: string;
  defaultStatus: string;
};

export default function AdminInlineOrderStatusFields({ orderNumber, defaultStatus }: AdminInlineOrderStatusFieldsProps) {
  const { pending } = useFormStatus();
  const statusRef = useRef<HTMLSelectElement | null>(null);
  const cancelReasonRef = useRef<HTMLInputElement | null>(null);
  const targetFormRef = useRef<HTMLFormElement | null>(null);

  const [isCancelModalOpen, setIsCancelModalOpen] = useState(false);
  const [cancelReasonDraft, setCancelReasonDraft] = useState("");
  const [cancelReasonError, setCancelReasonError] = useState("");

  const reasonRequiredStatuses = new Set(["cancel_requested", "cancelled", "refund_requested", "refund_rejected"]);

  const handleStatusChange: ChangeEventHandler<HTMLSelectElement> = (event) => {
    if (!reasonRequiredStatuses.has(event.target.value) && cancelReasonRef.current) {
      cancelReasonRef.current.value = "";
    }
  };

  const handleSubmitClick: MouseEventHandler<HTMLButtonElement> = (event) => {
    const selectedStatus = statusRef.current?.value;
    if (!selectedStatus || !reasonRequiredStatuses.has(selectedStatus)) {
      if (cancelReasonRef.current) {
        cancelReasonRef.current.value = "";
      }
      return;
    }

    event.preventDefault();
    targetFormRef.current = event.currentTarget.form;
    setCancelReasonDraft("");
    setCancelReasonError("");
    setIsCancelModalOpen(true);
  };

  const handleCancelModalClose = () => {
    if (pending) return;
    setIsCancelModalOpen(false);
    setCancelReasonError("");
  };

  const handleCancelModalConfirm = () => {
    const reason = cancelReasonDraft.trim();

    if (reason.length < 2) {
      setCancelReasonError("취소 사유를 2자 이상 입력해주세요.");
      return;
    }

    if (cancelReasonRef.current) {
      cancelReasonRef.current.value = reason;
    }

    setIsCancelModalOpen(false);
    setCancelReasonError("");
    targetFormRef.current?.requestSubmit();
  };

  return (
    <>
      <input ref={cancelReasonRef} type="hidden" name="cancelReason" defaultValue="" />
      <select
        ref={statusRef}
        name="status"
        defaultValue={defaultStatus}
        onChange={handleStatusChange}
        aria-label={`${orderNumber} 상태 변경`}
        disabled={pending}
        className="h-8 rounded-md border border-slate-300 bg-white px-2 text-xs text-slate-700 disabled:cursor-not-allowed disabled:bg-slate-100"
      >
        <option value="pending">결제대기</option>
        <option value="paid">결제완료</option>
        <option value="preparing">상품준비중</option>
        <option value="shipping">배송중</option>
        <option value="delivered">배송완료</option>
        <option value="cancel_requested">취소요청</option>
        <option value="cancelled">주문취소</option>
        <option value="refund_requested">환불요청</option>
        <option value="refund_completed">환불완료</option>
        <option value="refund_rejected">환불거절</option>
      </select>

      <button
        type="submit"
        disabled={pending}
        onClick={handleSubmitClick}
        className="h-8 rounded-md border border-slate-300 px-2 text-xs text-slate-700 hover:bg-slate-100 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-400"
      >
        {pending ? "저장중..." : "저장"}
      </button>

      {isCancelModalOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-xl bg-white p-5 shadow-lg">
            <h4 className="text-base font-semibold text-slate-900">사유 입력</h4>
            <p className="mt-1 text-sm text-slate-600">주문번호 {orderNumber} 상태 변경 사유를 입력해주세요.</p>

            <div className="mt-4 space-y-1">
              <label htmlFor={`cancel-reason-${orderNumber}`} className="text-xs text-slate-500">
                사유 (2자 이상)
              </label>
              <textarea
                id={`cancel-reason-${orderNumber}`}
                value={cancelReasonDraft}
                onChange={(event) => {
                  setCancelReasonDraft(event.target.value);
                  if (cancelReasonError) setCancelReasonError("");
                }}
                rows={3}
                className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-700 outline-none focus:border-slate-500"
                placeholder="예: 고객 요청으로 상태 변경"
              />
              {cancelReasonError ? <p className="text-xs text-rose-600">{cancelReasonError}</p> : null}
            </div>

            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={handleCancelModalClose}
                className="h-9 rounded-md border border-slate-300 px-3 text-sm text-slate-700 hover:bg-slate-100"
              >
                닫기
              </button>
              <button type="button" onClick={handleCancelModalConfirm} className="h-9 rounded-md bg-slate-900 px-3 text-sm text-white hover:bg-black">
                사유와 함께 저장
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
