export type SignupAgreementKey = "age14" | "terms" | "privacy" | "emailMarketing" | "smsMarketing";

export type SignupAgreementItem = {
  key: SignupAgreementKey;
  label: string;
  required: boolean;
  description?: string;
};

export const SIGNUP_AGREEMENTS: SignupAgreementItem[] = [
  {
    key: "age14",
    label: "만 14세 이상입니다.",
    required: true,
  },
  {
    key: "terms",
    label: "이용약관 동의",
    required: true,
    description: "이용약관 내용을 입력해주세요.",
  },
  {
    key: "privacy",
    label: "개인정보 수집/이용 동의",
    required: true,
    description: "개인정보 처리방침 내용을 입력해주세요.",
  },
  {
    key: "emailMarketing",
    label: "이메일 수신 동의",
    required: false,
    description: "마케팅 수신 동의 내용을 입력해주세요.",
  },
  {
    key: "smsMarketing",
    label: "SMS 수신 동의",
    required: false,
    description: "마케팅 수신 동의 내용을 입력해주세요.",
  },
];
